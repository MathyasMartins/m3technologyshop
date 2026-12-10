import { createHmac, timingSafeEqual } from "node:crypto";
import { Prisma, type PaymentStatus } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { mercadoPagoPayment } from "../lib/mercado-pago.js";

function parseSignature(header: string) {
  const values = Object.fromEntries(
    header.split(",").map((part) => {
      const [key, value] = part.trim().split("=");
      return [key, value];
    }),
  );
  return { ts: values.ts, v1: values.v1 };
}

function isValidSignature({ signature, requestId, dataId }: {
  signature: string;
  requestId: string;
  dataId: string;
}) {
  const { ts, v1 } = parseSignature(signature);
  if (!ts || !v1) return false;

  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const expected = createHmac("sha256", env.mercadoPagoWebhookSecret)
    .update(manifest)
    .digest("hex");

  const expectedBuffer = Buffer.from(expected, "utf8");
  const receivedBuffer = Buffer.from(v1, "utf8");
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

const statusMap: Record<string, PaymentStatus> = {
  pending: "PENDING",
  approved: "APPROVED",
  authorized: "AUTHORIZED",
  in_process: "IN_PROCESS",
  rejected: "REJECTED",
  cancelled: "CANCELLED",
  refunded: "REFUNDED",
  charged_back: "CHARGEBACK",
};

export class WebhookService {
  async processPaymentNotification(params: {
    signature?: string;
    requestId?: string;
    dataId?: string;
  }) {
    const { signature, requestId, dataId } = params;
    if (!signature || !requestId || !dataId || !isValidSignature({ signature, requestId, dataId })) {
      throw new Error("Assinatura do webhook inválida");
    }

    const providerPayment = await mercadoPagoPayment.get({ id: dataId });
    const providerStatus = statusMap[providerPayment.status ?? "pending"] ?? "PENDING";
    const orderStatus = providerStatus === "CREATED" ? "PENDING" : providerStatus;
    const externalReference = providerPayment.external_reference;

    return prisma.$transaction(async (tx) => {
      const existingPayment = await tx.payment.findUnique({
        where: { providerPaymentId: dataId },
        include: { order: { include: { items: true } } },
      });

      const payment =
        existingPayment ??
        (externalReference
          ? await tx.payment.findFirst({
              where: { order: { orderNumber: externalReference } },
              include: { order: { include: { items: true } } },
            })
          : null);

      if (!payment) throw new Error("Pagamento não associado a um pedido local");

      if (
        payment.status === "APPROVED" &&
        providerStatus === "APPROVED" &&
        payment.order.fulfillmentStatus === "CONFIRMED"
      ) {
        return { processed: false, reason: "notificação já processada", orderId: payment.orderId };
      }

      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          providerPaymentId: dataId,
          status: providerStatus,
          statusDetail: providerPayment.status_detail,
          paymentType: providerPayment.payment_type_id,
          installments: providerPayment.installments,
          rawResponse: JSON.parse(JSON.stringify(providerPayment)) as Prisma.InputJsonValue,
          processedAt: new Date(),
        },
      });

      if (providerStatus !== "APPROVED") {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { paymentStatus: orderStatus },
        });
        return { processed: true, orderId: payment.orderId, status: updatedPayment.status };
      }

      for (const item of payment.order.items) {
        const result = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (result.count !== 1) {
          throw new Error(`Estoque insuficiente para o produto ${item.productId}; pagamento requer conciliação/refund`);
        }
      }

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: "APPROVED",
          fulfillmentStatus: "CONFIRMED",
          paidAt: new Date(),
        },
      });

      return { processed: true, orderId: payment.orderId, status: updatedPayment.status };
    });
  }
}

export const webhookService = new WebhookService();
