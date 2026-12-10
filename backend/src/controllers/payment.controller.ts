import type { Request, Response, NextFunction } from "express";
import { processPaymentSchema } from "../validators/payment.js";
import { paymentService } from "../services/payment.service.js";

export async function processPaymentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Autenticação necessária" });
      return;
    }

    const parsed = processPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Payload de pagamento inválido", details: parsed.error.flatten() });
      return;
    }

    const result = await paymentService.processPayment(req.user.id, parsed.data);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}
