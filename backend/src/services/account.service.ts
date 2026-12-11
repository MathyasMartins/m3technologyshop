import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { badRequest, conflict } from "../lib/errors.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { emailService } from "./email.service.js";
import { publicUser } from "./auth.service.js";

// Direitos do titular (LGPD art. 18): correção, acesso/portabilidade e eliminação.

export function updateProfile(userId: string, input: { name?: string; phone?: string | null }) {
  return prisma.user.update({ where: { id: userId }, data: input, select: publicUser });
}

/** Cópia completa dos dados da conta em formato eletrônico (LGPD art. 19, §3º). */
export async function exportData(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      ...publicUser,
      createdAt: true,
      updatedAt: true,
      legalVersion: true,
      legalAcceptedAt: true,
      addresses: { omit: { userId: true } },
      orders: {
        orderBy: { createdAt: "desc" },
        select: {
          orderNumber: true,
          createdAt: true,
          paymentStatus: true,
          fulfillmentStatus: true,
          subtotal: true,
          shippingAmount: true,
          shippingServiceName: true,
          totalAmount: true,
          shippingAddressSnapshot: true,
          paidAt: true,
          items: { select: { productName: true, productSku: true, unitPrice: true, quantity: true, lineTotal: true } },
          payments: { select: { paymentType: true, installments: true, status: true, createdAt: true } },
        },
      },
      reviews: { select: { rating: true, comment: true, createdAt: true, product: { select: { name: true } } } },
      messages: { select: { subject: true, message: true, status: true, createdAt: true } },
    },
  });
  return { exportedAt: new Date().toISOString(), account: user };
}

const IN_PROGRESS: Prisma.OrderWhereInput = {
  OR: [
    { paymentStatus: { in: ["PENDING", "PROCESSING", "IN_PROCESS", "AUTHORIZED"] } },
    { paymentStatus: "APPROVED", fulfillmentStatus: { in: ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"] } },
  ],
};

/**
 * Exclusão da conta: anonimiza o cadastro e apaga endereços, avaliações, mensagens e links.
 * Pedidos ficam guardados (obrigação legal/fiscal — LGPD art. 16, I), ligados a um cadastro sem dados pessoais.
 */
export async function deleteAccount(userId: string, password: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true, role: true, passwordHash: true } });
  if (!(await verifyPassword(password, user.passwordHash))) throw badRequest("Senha incorreta.");
  if (user.role === "ADMIN") throw conflict("Contas de administrador não podem ser excluídas por aqui. Remova o acesso de administrador antes.");

  const activeOrders = await prisma.order.count({ where: { userId, ...IN_PROGRESS } });
  if (activeOrders > 0) {
    throw conflict("Você tem pedidos em andamento. A exclusão fica disponível depois da entrega ou do cancelamento — ou fale com o suporte.");
  }

  await prisma.$transaction([
    prisma.address.deleteMany({ where: { userId } }),
    prisma.review.deleteMany({ where: { userId } }),
    prisma.contactMessage.deleteMany({ where: { OR: [{ userId }, { email: user.email }] } }),
    prisma.authToken.deleteMany({ where: { userId } }),
    prisma.user.update({
      where: { id: userId },
      data: {
        name: "Conta excluída",
        email: `excluida-${userId}@conta-excluida.invalid`,
        phone: null,
        passwordHash: await hashPassword(randomBytes(32).toString("hex")),
        isActive: false,
        emailVerifiedAt: null,
        sessionVersion: { increment: 1 },
        deletedAt: new Date(),
      },
    }),
  ]);

  await emailService
    .sendAccountDeleted({ name: user.name, email: user.email })
    .catch((error) => console.error("[conta] confirmação de exclusão não enviada:", (error as Error).message));
}
