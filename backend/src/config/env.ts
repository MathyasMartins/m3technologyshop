import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variável de ambiente ausente: ${name}`);
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3333),
  frontendUrl: required("FRONTEND_URL"),
  jwtSecret: required("JWT_SECRET"),
  mercadoPagoAccessToken: required("MERCADOPAGO_ACCESS_TOKEN"),
  mercadoPagoWebhookSecret: required("MERCADOPAGO_WEBHOOK_SECRET"),
};

if (!Number.isInteger(env.port) || env.port <= 0) {
  throw new Error("PORT deve ser um número inteiro positivo");
}
