import { Router } from "express";
import { getMyOrder } from "../controllers/order.controller";
import { requireAuth } from "../middlewares/auth.middleware";

const router = Router();
router.get("/orders/:id", requireAuth, getMyOrder);
export default router;
