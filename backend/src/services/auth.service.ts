import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { AppError, conflict, notFound } from "../lib/errors.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { signAccessToken } from "../middlewares/auth.middleware.js";

const publicUser = { id: true, name: true, email: true, phone: true, role: true } as const;

// Hash fixo usado quando o e-mail não existe, para o tempo de resposta não revelar
// quais e-mails têm conta.
const DUMMY_HASH = hashPassword("dummy-password-for-timing");

export async function register(input: { name: string; email: string; password: string }) {
  try {
    const user = await prisma.user.create({
      data: { name: input.name, email: input.email, passwordHash: await hashPassword(input.password) },
      select: publicUser,
    });
    return { token: signAccessToken(user), user };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflict("Já existe uma conta com este e-mail.");
    }
    throw error;
  }
}

export async function login(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...publicUser, passwordHash: true, isActive: true },
  });

  const valid = await verifyPassword(input.password, user?.passwordHash ?? (await DUMMY_HASH));
  if (!user || !valid) throw new AppError(401, "E-mail ou senha inválidos.");
  if (!user.isActive) throw new AppError(403, "Conta desativada. Fale com o suporte.");

  const { passwordHash: _hash, isActive: _active, ...safeUser } = user;
  return { token: signAccessToken(safeUser), user: safeUser };
}

export async function getMe(userId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, isActive: true }, select: publicUser });
  if (!user) throw notFound("Conta não encontrada.");
  return user;
}
