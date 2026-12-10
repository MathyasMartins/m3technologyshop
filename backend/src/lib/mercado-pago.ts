import { MercadoPagoConfig, Order } from "mercadopago";
import { env } from "../config/env.js";

const mercadoPago = new MercadoPagoConfig({
  accessToken: env.mercadoPagoAccessToken,
  options: { timeout: 20_000 },
});

/** Cliente da API de Orders (Checkout Transparente). */
export const mercadoPagoOrders = new Order(mercadoPago);
