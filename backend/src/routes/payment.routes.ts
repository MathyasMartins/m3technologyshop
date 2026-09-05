import { Router } from "express";
import { processPaymentController } from "../controllers/payment.controller";
import { requireAuth } from "../middlewares/auth.middleware";

const router = Router();

router.post("/process_payment", requireAuth, processPaymentController);

export default router;
