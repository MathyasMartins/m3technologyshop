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
  // Frete fixo por pedido, em reais. 0 = frete grátis.
  shippingFlatAmount: optionalNumber("SHIPPING_FLAT_AMOUNT", 0),
};

if (!Number.isInteger(env.port) || env.port <= 0) {
  throw new Error("PORT deve ser um número inteiro positivo");
}

if (env.jwtSecret.length < 32) {
  throw new Error("JWT_SECRET deve ter pelo menos 32 caracteres");
}
