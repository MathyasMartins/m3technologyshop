import { randomUUID } from "node:crypto";
import { Prisma, type OrderPaymentStatus, type PaymentStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { mercadoPagoPayment } from "../lib/mercado-pago.js";
import type { ProcessPaymentInput } from "../validators/payment.js";

const paymentStatusMap: Record<string, PaymentStatus> = {
  pending: "PENDING",
  approved: "APPROVED",
  authorized: "AUTHORIZED",
  in_process: "IN_PROCESS",
  rejected: "REJECTED",
  cancelled: "CANCELLED",
  refunded: "REFUNDED",
  charged_back: "CHARGEBACK",
};

function orderPaymentStatus(status: PaymentStatus): OrderPaymentStatus {
  return status === "CREATED" ? "PENDING" : status;
}

function mergeItems(items: ProcessPaymentInput["items"]) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }
  return [...quantities.entries()].map(([productId, quantity]) => ({ productId, quantity }));
}

function toMoney(value: Prisma.Decimal) {
  return value.toDecimalPlaces(2);
}

export class PaymentService {
  async processPayment(userId: string, input: ProcessPaymentInput) {
    const existingPayment = await prisma.payment.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { order: true },
    });
    if (existingPayment) return this.publicPaymentResult(existingPayment);

    const items = mergeItems(input.items);
    const productIds = items.map((item) => item.productId);

    const [products, address] = await Promise.all([
      prisma.product.findMany({
        where: { id: { in: productIds }, isActive: true },
        include: { images: { where: { isPrimary: true }, take: 1 } },
      }),
      prisma.address.findFirst({ where: { id: input.addressId, userId } }),
    ]);

    if (!address) throw new Error("Endereço não encontrado para este cliente");
    if (products.length !== productIds.length) {
      throw new Error("Um ou mais produtos não estão disponíveis");
    }

    const productById = new Map(products.map((product) => [product.id, product]));
    const orderItems = items.map(({ productId, quantity }) => {
      const product = productById.get(productId)!;
      if (product.stock < quantity) {
        throw new Error(`Estoque insuficiente para o produto ${product.name}`);
      }
      const lineTotal = toMoney(product.price.mul(quantity));
      return {
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        unitPrice: toMoney(product.price),
        quantity,
        lineTotal,
      };
    });

    const subtotal = toMoney(
      orderItems.reduce((sum, item) => sum.add(item.lineTotal), new Prisma.Decimal(0)),
    );
    const shippingAmount = new Prisma.Decimal(0);
    const discountAmount = new Prisma.Decimal(0);
    const totalAmount = toMoney(subtotal.add(shippingAmount).sub(discountAmount));
    const orderNumber = `ORD-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId,
        addressId: address.id,
        subtotal,
        shippingAmount,
        discountAmount,
        totalAmount,
        shippingAddressSnapshot: {
          recipientName: address.recipientName,
          street: address.street,
          number: address.number,
          complement: address.complement,
          neighborhood: address.neighborhood,
          city: address.city,
          state: address.state,
          postalCode: address.postalCode,
          country: address.country,
        },
        items: { create: orderItems },
        payments: {
          create: {
            idempotencyKey: input.idempotencyKey,
            transactionAmount: totalAmount,
            status: "CREATED",
          },
        },
      },
      include: { payments: true },
    });

    const paymentRecord = order.payments[0];

    try {
      const mercadoPagoResponse = await mercadoPagoPayment.create({
        body: {
          transaction_amount: Number(totalAmount.toFixed(2)),
          token: input.payment.token,
          description: `Pedido ${order.orderNumber}`,
          installments: input.payment.installments,
          payment_method_id: input.payment.paymentMethodId,
          issuer_id:
            input.payment.issuerId === undefined ? undefined : Number(input.payment.issuerId),
          payer: input.payment.payer,
          external_reference: order.orderNumber,
          metadata: { orderId: order.id, paymentId: paymentRecord.id },
        },
        requestOptions: { idempotencyKey: input.idempotencyKey },
      });

      const normalizedStatus = paymentStatusMap[mercadoPagoResponse.status ?? "pending"] ?? "PENDING";
      const updatedPayment = await prisma.payment.update({
        where: { id: paymentRecord.id },
        data: {
          providerPaymentId: mercadoPagoResponse.id?.toString(),
          status: normalizedStatus,
          paymentType: mercadoPagoResponse.payment_type_id,
          installments: mercadoPagoResponse.installments,
          statusDetail: mercadoPagoResponse.status_detail,
          rawResponse: JSON.parse(JSON.stringify(mercadoPagoResponse)) as Prisma.InputJsonValue,
        },
        include: { order: true },
      });

      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: orderPaymentStatus(normalizedStatus) },
      });

      return this.publicPaymentResult(updatedPayment);
    } catch (error) {
      await prisma.payment.update({
        where: { id: paymentRecord.id },
        data: { status: "REJECTED", statusDetail: "provider_request_failed" },
      });
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: "REJECTED" },
      });
      throw error;
    }
  }

  private publicPaymentResult(payment: Prisma.PaymentGetPayload<{ include: { order: true } }>) {
    return {
      orderId: payment.orderId,
      orderNumber: payment.order.orderNumber,
      paymentId: payment.providerPaymentId,
      paymentStatus: payment.status,
      orderPaymentStatus: payment.order.paymentStatus,
      totalAmount: payment.order.totalAmount.toFixed(2),
    };
  }
}

export const paymentService = new PaymentService();
