import type { NextFunction, Request, Response } from "express";
import { getOrderForCustomer } from "../services/order.service.js";

export async function getMyOrder(req: Request, res: Response, next: NextFunction) {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: "Autenticação necessária." });
    return;
  }

  try {
    const orderId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const order = await getOrderForCustomer(orderId, userId);
    res.status(200).json(order);
  } catch (error) {
    next(error);
  }
}
