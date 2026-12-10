import { Router } from "express";
import { mercadoPagoWebhookController } from "../controllers/webhook.controller.js";

const router = Router();

router.post("/webhooks/mercado-pago", mercadoPagoWebhookController);

export default router;
