import { Prisma, type OrderPaymentStatus, type PaymentStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";

/** Formato mínimo de uma order da API do Mercado Pago que usamos aqui. */
export type ProviderOrder = {
  id?: string;
  status?: string;
  status_detail?: string;
  external_reference?: string;
  transactions?: {
    payments?: Array<{
      status?: string;
      status_detail?: string;
      payment_method?: {
        id?: string;
        type?: string;
        installments?: number;
        qr_code?: string;
        qr_code_base64?: string;
        ticket_url?: string;
      };
      date_of_expiration?: string;
    }>;
  };
};

/**
 * Status da order no Mercado Pago -> status interno.
 * processed/accredited = pago; action_required = aguardando (ex.: PIX);
 * failed = recusado; canceled = cancelado/expirado.
 */
export function mapProviderStatus(status?: string): PaymentStatus {
  switch (status) {
    case "processed":
      return "APPROVED";
    case "processing":
      return "IN_PROCESS";
    case "created":
    case "action_required":
      return "PENDING";
    case "failed":
      return "REJECTED";
    case "canceled":
    case "cancelled":
    case "expired":
      return "CANCELLED";
    case "refunded":
      return "REFUNDED";
    case "charged_back":
      return "CHARGEBACK";
    default:
      return "PENDING";
  }
}

const toOrderStatus = (status: PaymentStatus): OrderPaymentStatus => (status === "CREATED" ? "PENDING" : status);
const NON_FINAL: PaymentStatus[] = ["CREATED", "PENDING", "IN_PROCESS"];
const toJson = (value: unknown) => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;

/**
 * Aplica o estado atual de uma order do Mercado Pago ao pagamento/pedido local.
 * Idempotente: pode ser chamada pelo checkout e pelo webhook, em qualquer ordem
 * e quantas vezes for; o estoque só é baixado na primeira transição para pago.
 */
export async function syncPaymentFromProvider(paymentId: string, providerOrder: ProviderOrder) {
  const status = mapProviderStatus(providerOrder.status);
  const providerPayment = providerOrder.transactions?.payments?.[0];

  return prisma.$transaction(async (tx) => {
    const current = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      include: { order: { include: { items: true } } },
    });
    const order = current.order;

    // Notificações podem chegar fora de ordem: não rebaixa um pedido já pago
    // para um estado intermediário.
    if (order.paidAt && NON_FINAL.includes(status)) return { status: current.status, orderId: order.id };

    await tx.payment.update({
      where: { id: paymentId },
      data: {
        providerPaymentId: providerOrder.id ?? current.providerPaymentId,
        status,
        statusDetail: providerOrder.status_detail ?? providerPayment?.status_detail ?? null,
        paymentType: providerPayment?.payment_method?.type ?? current.paymentType,
        installments: providerPayment?.payment_method?.installments ?? current.installments,
        rawResponse: toJson(providerOrder),
        processedAt: new Date(),
      },
    });

    if (status === "APPROVED") {
      const firstApproval = await tx.order.updateMany({
        where: { id: order.id, paidAt: null },
        data: { paidAt: new Date(), paymentStatus: "APPROVED", cancelledAt: null },
      });

      if (firstApproval.count === 1) {
        let stockOk = true;
        for (const item of order.items) {
          const updated = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (updated.count !== 1) stockOk = false;
        }
        // Sem estoque suficiente o pedido fica pago porém PENDENTE de confirmação,
        // para a administração decidir (repor estoque ou estornar).
        await tx.order.update({
          where: { id: order.id },
          data: { fulfillmentStatus: stockOk ? "CONFIRMED" : "PENDING" },
        });
        if (!stockOk) {
          console.error(`[pedido ${order.orderNumber}] pago sem estoque suficiente; requer ação da administração`);
        }
      }
      return { status, orderId: order.id };
    }

    const data: Prisma.OrderUpdateInput = { paymentStatus: toOrderStatus(status) };
    if ((status === "REJECTED" || status === "CANCELLED") && !order.paidAt) {
      data.fulfillmentStatus = "CANCELLED";
      data.cancelledAt = new Date();
    }
    await tx.order.update({ where: { id: order.id }, data });
    return { status, orderId: order.id };
  });
}

/** Extrai os dados do PIX (QR code) gravados na resposta do provedor. */
export function extractPix(rawResponse: Prisma.JsonValue | null) {
  const raw = rawResponse as ProviderOrder | null;
  const payment = raw?.transactions?.payments?.[0];
  const method = payment?.payment_method;
  if (!method?.qr_code) return null;
  return {
    qrCode: method.qr_code,
    qrCodeBase64: method.qr_code_base64 ?? null,
    ticketUrl: method.ticket_url ?? null,
    expiresAt: payment?.date_of_expiration ?? null,
  };
}
