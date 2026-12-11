import { createHash, randomBytes } from "node:crypto";

/** Token aleatório para links de e-mail. Só o hash vai para o banco; o token puro só existe no link. */
export function createOneTimeToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
