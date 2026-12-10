import { Router } from "express";
import { getProductReviews, postProductReview } from "../controllers/review.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/products/:productId/reviews", getProductReviews);
router.post("/products/:productId/reviews", requireAuth, postProductReview);

export default router;
