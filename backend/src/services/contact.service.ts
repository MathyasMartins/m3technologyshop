import type { ContactMessageStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { notFound } from "../lib/errors.js";

export function createContactMessage(
  input: { name: string; email: string; subject: string; message: string },
  userId?: string,
) {
  return prisma.contactMessage.create({ data: { ...input, userId }, select: { id: true } });
}

export function adminListMessages() {
  return prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
}

export async function adminUpdateMessageStatus(id: string, status: ContactMessageStatus) {
  const resolved = status === "RESOLVED" || status === "CLOSED";
  const result = await prisma.contactMessage.updateMany({
    where: { id },
    data: { status, resolvedAt: resolved ? new Date() : null },
  });
  if (result.count === 0) throw notFound("Mensagem não encontrada.");
}
