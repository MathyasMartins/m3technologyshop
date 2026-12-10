import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    // Erros de banco não tratados já são registrados pelo errorHandler.
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["warn"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
