import { MercadoPagoConfig, Payment } from "mercadopago";
import { env } from "../config/env";

const mercadoPago = new MercadoPagoConfig({
  accessToken: env.mercadoPagoAccessToken,
});

export const mercadoPagoPayment = new Payment(mercadoPago);
