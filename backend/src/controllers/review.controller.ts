import type { NextFunction, Request, Response } from "express";
import { createReviewSchema } from "../validators/review.js";
import { createProductReview, listProductReviews } from "../services/review.service.js";

export async function getProductReviews(req: Request, res: Response, next: NextFunction) {
  try {
    const productId = Array.isArray(req.params.productId) ? req.params.productId[0] : req.params.productId;
    const reviews = await listProductReviews(productId);
    res.status(200).json({ reviews });
  } catch (error) {
    next(error);
  }
}

export async function postProductReview(req: Request, res: Response, next: NextFunction) {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: "Autenticação necessária." });
    return;
  }

  const parsed = createReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Nota e comentário são obrigatórios; a nota deve estar entre 1 e 5." });
    return;
  }

  try {
    const productId = Array.isArray(req.params.productId) ? req.params.productId[0] : req.params.productId;
    const review = await createProductReview(productId, userId, parsed.data);
    res.status(201).json({ review, verifiedPurchase: true });
  } catch (error) {
    next(error);
  }
}
