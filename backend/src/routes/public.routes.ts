import { Router, type Request } from "express";
import { optionalAuth, requireAuth } from "../middlewares/auth.middleware.js";
import { rateLimit } from "../middlewares/rate-limit.middleware.js";
import * as auth from "../services/auth.service.js";
import * as products from "../services/product.service.js";
import * as reviews from "../services/review.service.js";
import * as contact from "../services/contact.service.js";
import {
  contactSchema,
  createReviewSchema,
  emailOnlySchema,
  loginSchema,
  parse,
  productQuerySchema,
  registerSchema,
  resetPasswordSchema,
  tokenSchema,
} from "../validators/index.js";

const router = Router();
const param = (req: Request, name: string) => String(req.params[name]);

const authLimiter = rateLimit({ name: "auth", windowMs: 15 * 60_000, max: 20 });
const contactLimiter = rateLimit({ name: "contact", windowMs: 60 * 60_000, max: 10 });
// Rotas que disparam e-mail: limite menor para não virar ferramenta de spam.
const emailLimiter = rateLimit({ name: "auth-email", windowMs: 15 * 60_000, max: 5 });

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

router.post("/auth/verify-email", authLimiter, async (req, res) => {
  await auth.verifyEmail(parse(tokenSchema, req.body).token);
  res.json({ verified: true });
});

router.post("/auth/resend-verification", emailLimiter, requireAuth, async (req, res) => {
  res.json(await auth.resendVerification(req.user!.id));
});

router.post("/auth/forgot-password", emailLimiter, async (req, res) => {
  await auth.requestPasswordReset(parse(emailOnlySchema, req.body).email);
  res.json({ message: "Se houver uma conta com este e-mail, enviaremos um link para redefinir a senha." });
});

router.post("/auth/reset-password", authLimiter, async (req, res) => {
  const { token, password } = parse(resetPasswordSchema, req.body);
  await auth.resetPassword(token, password);
  res.json({ message: "Senha redefinida. Entre com a nova senha." });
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
