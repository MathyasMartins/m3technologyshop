import { Prisma, type AuthTokenType } from "@prisma/client";
import { siteUrl } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { AppError, badRequest, conflict, notFound } from "../lib/errors.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { createOneTimeToken, hashToken } from "../lib/tokens.js";
import { signAccessToken } from "../middlewares/auth.middleware.js";
import { emailService } from "./email.service.js";

export const publicUser = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  emailVerifiedAt: true,
} as const;

const TOKEN_TTL: Record<AuthTokenType, number> = {
  EMAIL_VERIFICATION: 24 * 60 * 60_000,
  PASSWORD_RESET: 60 * 60_000,
};

const INVALID_LINK = "Link inválido ou expirado. Solicite um novo.";

// Hash fixo usado quando o e-mail não existe, para o tempo de resposta não revelar
// quais e-mails têm conta.
const DUMMY_HASH = hashPassword("dummy-password-for-timing");

/** Gera um novo link de uso único, invalidando os anteriores do mesmo tipo. */
async function issueToken(userId: string, type: AuthTokenType) {
  const { token, tokenHash } = createOneTimeToken();
  await prisma.$transaction([
    prisma.authToken.deleteMany({ where: { userId, type, usedAt: null } }),
    prisma.authToken.create({ data: { userId, type, tokenHash, expiresAt: new Date(Date.now() + TOKEN_TTL[type]) } }),
  ]);
  return token;
}

/** Marca o token como usado de forma atômica: dois cliques simultâneos não usam o mesmo link. */
async function consumeToken(token: string, type: AuthTokenType) {
  const record = await prisma.authToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record || record.type !== type || record.usedAt || record.expiresAt < new Date()) throw badRequest(INVALID_LINK);
  const claimed = await prisma.authToken.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: new Date() } });
  if (claimed.count === 0) throw badRequest(INVALID_LINK);
  return record.userId;
}

async function sendVerification(user: { id: string; name: string; email: string }) {
  const token = await issueToken(user.id, "EMAIL_VERIFICATION");
  await emailService.sendEmailVerification(user, `${siteUrl}/verificar-email?token=${token}`);
}

export async function register(input: { name: string; email: string; password: string; legalVersion: string }) {
  let user;
  try {
    user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
        legalVersion: input.legalVersion,
        legalAcceptedAt: new Date(),
      },
      select: { ...publicUser, sessionVersion: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflict("Já existe uma conta com este e-mail.");
    }
    throw error;
  }

  // Falha no e-mail não impede o cadastro: o cliente pode pedir o reenvio na conta.
  await sendVerification(user).catch((error) => console.error("[cadastro] e-mail de verificação não enviado:", (error as Error).message));

  const { sessionVersion: _version, ...safeUser } = user;
  return { token: signAccessToken(user), user: safeUser };
}

export async function login(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...publicUser, passwordHash: true, isActive: true, sessionVersion: true },
  });

  const valid = await verifyPassword(input.password, user?.passwordHash ?? (await DUMMY_HASH));
  if (!user || !valid) throw new AppError(401, "E-mail ou senha inválidos.");
  if (!user.isActive) throw new AppError(403, "Conta desativada. Fale com o suporte.");

  const { passwordHash: _hash, isActive: _active, sessionVersion: _version, ...safeUser } = user;
  return { token: signAccessToken(user), user: safeUser };
}

export async function getMe(userId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, isActive: true }, select: publicUser });
  if (!user) throw notFound("Conta não encontrada.");
  return user;
}

// ---------- Verificação de e-mail ----------
export async function resendVerification(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, name: true, email: true, emailVerifiedAt: true } });
  if (user.emailVerifiedAt) return { alreadyVerified: true };
  await sendVerification(user);
  return { alreadyVerified: false };
}

export async function verifyEmail(token: string) {
  const userId = await consumeToken(token, "EMAIL_VERIFICATION");
  await prisma.user.updateMany({ where: { id: userId, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } });
}

// ---------- Recuperação de senha ----------
/**
 * Sempre responde igual, exista a conta ou não (não revela quem é cliente).
 * O envio roda em segundo plano para o tempo de resposta também não revelar.
 */
export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findFirst({ where: { email, isActive: true }, select: { id: true, name: true, email: true } });
  if (!user) return;
  void issueToken(user.id, "PASSWORD_RESET")
    .then((token) => emailService.sendPasswordReset(user, `${siteUrl}/redefinir-senha?token=${token}`))
    .catch((error) => console.error("[senha] e-mail de redefinição não enviado:", (error as Error).message));
}

export async function resetPassword(token: string, password: string) {
  const userId = await consumeToken(token, "PASSWORD_RESET");
  const account = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { isActive: true, emailVerifiedAt: true } });
  if (!account.isActive) throw new AppError(403, "Conta desativada. Fale com o suporte.");

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: await hashPassword(password),
      sessionVersion: { increment: 1 },
      // Quem recebeu o link no e-mail comprovou que o e-mail é seu.
      emailVerifiedAt: account.emailVerifiedAt ?? new Date(),
    },
    select: { name: true, email: true },
  });
  await prisma.authToken.deleteMany({ where: { userId, type: "PASSWORD_RESET", usedAt: null } });
  await emailService.sendPasswordChanged(user).catch((error) => console.error("[senha] aviso de alteração não enviado:", (error as Error).message));
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const current = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { passwordHash: true } });
  if (!(await verifyPassword(currentPassword, current.passwordHash))) throw badRequest("Senha atual incorreta.");

  const user = await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(newPassword), sessionVersion: { increment: 1 } },
    select: { ...publicUser, sessionVersion: true },
  });
  await emailService.sendPasswordChanged(user).catch((error) => console.error("[senha] aviso de alteração não enviado:", (error as Error).message));

  // Os outros dispositivos saem; este recebe um token novo para continuar logado.
  const { sessionVersion: _version, ...safeUser } = user;
  return { token: signAccessToken(user), user: safeUser };
}
