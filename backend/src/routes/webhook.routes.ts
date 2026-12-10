import { Router } from "express";
import { processOrderNotification } from "../services/webhook.service.js";

const router = Router();

// Cadastre no Mercado Pago: https://<api>/webhooks/mercado-pago (evento "Order").
router.post("/webhooks/mercado-pago", async (req, res) => {
  const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);
  const dataId = String(first(req.query["data.id"]) ?? req.body?.data?.id ?? "");
  const type = String(first(req.query.type) ?? req.body?.type ?? "") || undefined;

  const result = await processOrderNotification({
    signature: req.header("x-signature"),
    requestId: req.header("x-request-id"),
    dataId,
    type,
  });
  res.status(200).json({ received: true, ...result });
});

export default router;
