import type { OrderFulfillmentStatus, Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { notFound } from "../lib/errors.js";
import { extractPix } from "./payment-sync.service.js";

const orderSummary = {
  id: true,
  orderNumber: true,
  paymentStatus: true,
  fulfillmentStatus: true,
  totalAmount: true,
  createdAt: true,
} satisfies Prisma.OrderSelect;

const orderDetail = {
  ...orderSummary,
  subtotal: true,
  shippingAmount: true,
  shippingServiceName: true,
  shippingDeliveryDays: true,
  discountAmount: true,
  shippingAddressSnapshot: true,
  paidAt: true,
  updatedAt: true,
  items: {
    orderBy: { createdAt: "asc" },
    select: {
      productId: true,
      productName: true,
      productSku: true,
      unitPrice: true,
      quantity: true,
      lineTotal: true,
      product: {
        select: {
          id: true,
          slug: true,
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true, altText: true } },
        },
      },
    },
  },
  payments: {
    orderBy: { createdAt: "desc" },
    take: 1,
    select: { status: true, statusDetail: true, paymentType: true, installments: true, rawResponse: true },
  },
} satisfies Prisma.OrderSelect;

type OrderDetailRecord = Prisma.OrderGetPayload<{ select: typeof orderDetail }>;

function present(order: OrderDetailRecord) {
  const { payments, ...rest } = order;
  const payment = payments[0];
  return {
    ...rest,
    payment: payment
      ? {
          status: payment.status,
          statusDetail: payment.statusDetail,
          paymentType: payment.paymentType,
          installments: payment.installments,
          // QR code do PIX enquanto o pagamento estiver aguardando.
          pix: payment.status === "PENDING" ? extractPix(payment.rawResponse) : null,
        }
      : null,
  };
}

export function listMyOrders(userId: string) {
  return prisma.order.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, select: orderSummary });
}

export async function getOrderForCustomer(orderId: string, userId: string) {
  // Filtrar por dono na mesma consulta evita revelar se um pedido de outra pessoa existe.
  const order = await prisma.order.findFirst({ where: { id: orderId, userId }, select: orderDetail });
  if (!order) throw notFound("Pedido não encontrado.");
  return present(order);
}

// ---------- Administração ----------
export async function adminListOrders(filter: { paymentStatus?: string; fulfillmentStatus?: string }) {
  const orders = await prisma.order.findMany({
    where: {
      ...(filter.paymentStatus ? { paymentStatus: filter.paymentStatus as Prisma.EnumOrderPaymentStatusFilter["equals"] } : {}),
      ...(filter.fulfillmentStatus
        ? { fulfillmentStatus: filter.fulfillmentStatus as Prisma.EnumOrderFulfillmentStatusFilter["equals"] }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { ...orderDetail, user: { select: { id: true, name: true, email: true, phone: true } } },
  });
  return orders.map(({ user, ...order }) => ({ ...present(order), user }));
}

export async function adminUpdateFulfillment(orderId: string, fulfillmentStatus: OrderFulfillmentStatus) {
  const result = await prisma.order.updateMany({
    where: { id: orderId },
    data: { fulfillmentStatus, ...(fulfillmentStatus === "CANCELLED" ? { cancelledAt: new Date() } : {}) },
  });
  if (result.count === 0) throw notFound("Pedido não encontrado.");
}
