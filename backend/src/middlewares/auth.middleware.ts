import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { UserRole } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";

type AccessTokenPayload = {
  sub: string;
  role: UserRole;
};

export function signAccessToken(user: { id: string; role: UserRole }) {
  return jwt.sign({ role: user.role }, env.jwtSecret, {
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
  return { id: payload.sub, role: payload.role };
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = readToken(req);
  if (!token) {
    res.status(401).json({ error: "Autenticação necessária." });
    return;
  }

  try {
    req.user = decode(token);
    next();
  } catch {
    res.status(401).json({ error: "Sessão expirada. Entre novamente." });
  }
}

/** Preenche req.user se houver token válido, sem exigir login. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = readToken(req);
  if (token) {
    try {
      req.user = decode(token);
    } catch {
      /* token inválido: segue como visitante */
    }
  }
  next();
}

/** Exige ADMIN conferindo no banco (um rebaixamento vale na hora, sem esperar o token expirar). */
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: "Autenticação necessária." });
    return;
  }
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true, isActive: true },
    });
    if (!user || !user.isActive || user.role !== "ADMIN") {
      res.status(403).json({ error: "Acesso restrito à administração." });
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}
