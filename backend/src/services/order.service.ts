import { prisma } from "../lib/prisma.js";

export class OrderServiceError extends Error {
  constructor(public readonly statusCode: 403 | 404, message: string) {
    super(message);
    this.name = "OrderServiceError";
  }
}

export async function getOrderForCustomer(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      orderNumber: true,
      paymentStatus: true,
      fulfillmentStatus: true,
      totalAmount: true,
      subtotal: true,
      shippingAmount: true,
      createdAt: true,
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
              images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, altText: true } },
            },
          },
        },
      },
    },
  });

  if (!order) throw new OrderServiceError(404, "Pedido não encontrado.");
  const owner = await prisma.order.findFirst({ where: { id: orderId, userId }, select: { id: true } });
  if (!owner) throw new OrderServiceError(403, "Você não tem acesso a este pedido.");

  return order;
}
