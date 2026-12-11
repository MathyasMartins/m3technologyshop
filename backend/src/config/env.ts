import "dotenv/config";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Variável de ambiente ausente: ${name}`);
  return value;
}

function optionalNumber(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} deve ser um número maior ou igual a zero`);
  }
  return value;
}

function optional(name: string): string | undefined {
  return process.env[name]?.trim() || undefined;
}

// FRONTEND_URL aceita uma ou mais origens separadas por vírgula
// (ex.: domínio da Vercel + domínio próprio). Barras finais são ignoradas.
const frontendUrls = required("FRONTEND_URL")
  .split(",")
  .map((url) => url.trim().replace(/\/+$/, ""))
  .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3333),
  frontendUrls,
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || "7d",
  mercadoPagoAccessToken: required("MERCADOPAGO_ACCESS_TOKEN"),
  mercadoPagoWebhookSecret: required("MERCADOPAGO_WEBHOOK_SECRET"),
  // Texto exibido na fatura do cartão (opcional, até 50 caracteres no Mercado Pago).
  statementDescriptor: process.env.MERCADOPAGO_STATEMENT_DESCRIPTOR?.trim().slice(0, 50) || undefined,
  // Frete fixo por pedido, em reais, usado só enquanto o Melhor Envio não estiver configurado.
  shippingFlatAmount: optionalNumber("SHIPPING_FLAT_AMOUNT", 0),

  // E-mails transacionais (Brevo). Sem chave: em desenvolvimento os e-mails aparecem no console.
  brevoApiKey: optional("BREVO_API_KEY"),
  emailFrom: optional("EMAIL_FROM"),
  emailFromName: optional("EMAIL_FROM_NAME") ?? "M³ Technology",
  emailReplyTo: optional("EMAIL_REPLY_TO"),

  // Cotação de frete (Melhor Envio).
  melhorEnvioToken: optional("MELHORENVIO_TOKEN"),
  melhorEnvioSandbox: optional("MELHORENVIO_ENV") === "sandbox",
  melhorEnvioUserAgent: optional("MELHORENVIO_USER_AGENT"),
  shippingOriginCep: optional("SHIPPING_ORIGIN_CEP")?.replace(/\D/g, ""),

  // Upload de imagens (Cloudinary).
  cloudinaryCloudName: optional("CLOUDINARY_CLOUD_NAME"),
  cloudinaryApiKey: optional("CLOUDINARY_API_KEY"),
  cloudinaryApiSecret: optional("CLOUDINARY_API_SECRET"),
  cloudinaryFolder: optional("CLOUDINARY_FOLDER") ?? "m3-technology/produtos",
};

/** Endereço público do site, usado nos links enviados por e-mail. */
export const siteUrl = frontendUrls[0];

if (!Number.isInteger(env.port) || env.port <= 0) {
  throw new Error("PORT deve ser um número inteiro positivo");
}

if (env.jwtSecret.length < 32) {
  throw new Error("JWT_SECRET deve ter pelo menos 32 caracteres");
}

if (env.brevoApiKey && !env.emailFrom) {
  throw new Error("EMAIL_FROM é obrigatório quando BREVO_API_KEY está definido (remetente verificado no Brevo)");
}

if (env.melhorEnvioToken) {
  if (!env.melhorEnvioUserAgent) {
    throw new Error('MELHORENVIO_USER_AGENT é obrigatório com o Melhor Envio (ex.: "M3 Technology (contato@seudominio.com.br)")');
  }
  if (env.shippingOriginCep?.length !== 8) throw new Error("SHIPPING_ORIGIN_CEP deve ter 8 dígitos");
}

if (env.nodeEnv === "production" && !env.brevoApiKey) {
  console.warn("[e-mail] BREVO_API_KEY não configurada: verificação de e-mail e recuperação de senha não vão funcionar.");
}
