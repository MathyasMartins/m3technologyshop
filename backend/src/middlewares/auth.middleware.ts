import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { UserRole } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";

type AccessTokenPayload = {
  sub: string;
  role: UserRole;
  sv?: number;
};

export function signAccessToken(user: { id: string; role: UserRole; sessionVersion: number }) {
  return jwt.sign({ role: user.role, sv: user.sessionVersion }, env.jwtSecret, {
    subject: user.id,
    expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

function readToken(req: Request) {
  const authorization = req.header("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : undefined;
}

function decode(token: string) {
  const payload = jwt.verify(token, env.jwtSecret) as AccessTokenPayload;
  if (!payload.sub || !payload.role) throw new Error("Token inválido");
  return { id: payload.sub, role: payload.role, sessionVersion: payload.sv ?? 0 };
}

/**
 * Exige login e confere a conta no banco: conta desativada/excluída, senha trocada
 * (sessionVersion) ou mudança de papel valem na hora, sem esperar o token expirar.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = readToken(req);
  if (!token) {
    res.status(401).json({ error: "Autenticação necessária." });
    return;
  }

  let claims: ReturnType<typeof decode>;
  try {
    claims = decode(token);
  } catch {
    res.status(401).json({ error: "Sessão expirada. Entre novamente." });
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: claims.id },
      select: { role: true, isActive: true, sessionVersion: true },
    });
    if (!user || !user.isActive || user.sessionVersion !== claims.sessionVersion) {
      res.status(401).json({ error: "Sessão expirada. Entre novamente." });
      return;
    }
    req.user = { id: claims.id, role: user.role };
    next();
  } catch (error) {
    next(error);
  }
}

/** Preenche req.user se houver token válido, sem exigir login. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = readToken(req);
  if (token) {
    try {
      const { id, role } = decode(token);
      req.user = { id, role };
    } catch {
      /* token inválido: segue como visitante */
    }
  }
  next();
}

/** Usar depois de requireAuth, que já leu o papel atual direto do banco. */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== "ADMIN") {
    res.status(403).json({ error: "Acesso restrito à administração." });
    return;
  }
  next();
}
