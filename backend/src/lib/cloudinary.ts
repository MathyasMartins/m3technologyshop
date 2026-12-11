import { createHash } from "node:crypto";
import { env } from "../config/env.js";
import { AppError } from "./errors.js";

const ALLOWED_FORMATS = "jpg,jpeg,png,webp,avif";

/**
 * Assinatura para o navegador do admin enviar a imagem direto ao Cloudinary
 * (o arquivo não passa pelo nosso servidor e o segredo nunca sai daqui).
 * Regra do Cloudinary: parâmetros em ordem alfabética "a=1&b=2" + api_secret, SHA-1 em hex.
 * A assinatura vale por 1 hora a partir do timestamp.
 */
export function createUploadSignature() {
  const { cloudinaryCloudName: cloudName, cloudinaryApiKey: apiKey, cloudinaryApiSecret: apiSecret } = env;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError(503, "Upload de imagens não configurado. Defina as variáveis CLOUDINARY_* no servidor.");
  }

  const params: Record<string, string> = {
    allowed_formats: ALLOWED_FORMATS,
    folder: env.cloudinaryFolder,
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  const signature = createHash("sha1").update(toSign + apiSecret).digest("hex");

  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    apiKey,
    signature,
    ...params,
  };
}
