import { Router } from "express";
import { getMyOrder } from "../controllers/order.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();
router.get("/orders/:id", requireAuth, getMyOrder);
export default router;
