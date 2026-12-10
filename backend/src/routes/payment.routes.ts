import { Router } from "express";
import { processPaymentController } from "../controllers/payment.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/process_payment", requireAuth, processPaymentController);

export default router;
