import type { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { notFound } from "../lib/errors.js";
import type { addressSchema } from "../validators/index.js";

type AddressInput = z.infer<typeof addressSchema>;

export function listAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
}

export async function createAddress(userId: string, input: AddressInput) {
  return prisma.$transaction(async (tx) => {
    const count = await tx.address.count({ where: { userId } });
    // O primeiro endereço vira o padrão automaticamente.
    const isDefault = input.isDefault ?? count === 0;
    if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    return tx.address.create({ data: { ...input, userId, country: "BR", isDefault } });
  });
}

export async function deleteAddress(userId: string, addressId: string) {
  const result = await prisma.address.deleteMany({ where: { id: addressId, userId } });
  if (result.count === 0) throw notFound("Endereço não encontrado.");
}
