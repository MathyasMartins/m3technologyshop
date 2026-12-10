import type { Request, Response, NextFunction } from "express";
import { webhookService } from "../services/webhook.service.js";

export async function mercadoPagoWebhookController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const dataId = String(req.query["data.id"] ?? req.body?.data?.id ?? "");
    const result = await webhookService.processPaymentNotification({
      signature: req.header("x-signature"),
      requestId: req.header("x-request-id"),
      dataId,
    });

    res.status(200).json({ received: true, ...result });
  } catch (error) {
    next(error);
  }
}
