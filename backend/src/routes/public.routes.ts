import { Router, type Request } from "express";
import { optionalAuth, requireAuth } from "../middlewares/auth.middleware.js";
import { rateLimit } from "../middlewares/rate-limit.middleware.js";
import * as auth from "../services/auth.service.js";
import * as products from "../services/product.service.js";
import * as reviews from "../services/review.service.js";
import * as contact from "../services/contact.service.js";
import { contactSchema, createReviewSchema, loginSchema, parse, productQuerySchema, registerSchema } from "../validators/index.js";

const router = Router();
const param = (req: Request, name: string) => String(req.params[name]);

const authLimiter = rateLimit({ name: "auth", windowMs: 15 * 60_000, max: 20 });
const contactLimiter = rateLimit({ name: "contact", windowMs: 60 * 60_000, max: 10 });

// ---------- Autenticação ----------
router.post("/auth/register", authLimiter, async (req, res) => {
  res.status(201).json(await auth.register(parse(registerSchema, req.body)));
});

router.post("/auth/login", authLimiter, async (req, res) => {
  res.json(await auth.login(parse(loginSchema, req.body)));
});

router.get("/auth/me", requireAuth, async (req, res) => {
  res.json(await auth.getMe(req.user!.id));
});

// ---------- Catálogo ----------
router.get("/products", async (req, res) => {
  res.json(await products.listProducts(parse(productQuerySchema, req.query)));
});

router.get("/products/:idOrSlug", async (req, res) => {
  res.json(await products.getProduct(param(req, "idOrSlug")));
});

router.get("/categories", async (_req, res) => {
  res.json({ categories: await products.listCategories() });
});

router.get("/products/:productId/reviews", async (req, res) => {
  res.json({ reviews: await reviews.listProductReviews(param(req, "productId")) });
});

router.post("/products/:productId/reviews", requireAuth, async (req, res) => {
  const review = await reviews.createProductReview(param(req, "productId"), req.user!.id, parse(createReviewSchema, req.body));
  res.status(201).json({ review, verifiedPurchase: true });
});

// ---------- Contato ----------
router.post("/contact", contactLimiter, optionalAuth, async (req, res) => {
  res.status(201).json(await contact.createContactMessage(parse(contactSchema, req.body), req.user?.id));
});

export default router;
