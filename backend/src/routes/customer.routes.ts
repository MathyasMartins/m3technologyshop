import { Router, type Request } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { rateLimit } from "../middlewares/rate-limit.middleware.js";
import * as addresses from "../services/address.service.js";
import * as orders from "../services/order.service.js";
import * as checkout from "../services/checkout.service.js";
import * as account from "../services/account.service.js";
import * as auth from "../services/auth.service.js";
import {
  addressSchema,
  changePasswordSchema,
  checkoutSchema,
  deleteAccountSchema,
  parse,
  profileSchema,
  quoteSchema,
} from "../validators/index.js";

const router = Router();
const param = (req: Request, name: string) => String(req.params[name]);
const checkoutLimiter = rateLimit({ name: "checkout", windowMs: 10 * 60_000, max: 15 });
const quoteLimiter = rateLimit({ name: "quote", windowMs: 10 * 60_000, max: 60 });
const sensitiveLimiter = rateLimit({ name: "account-sensitive", windowMs: 15 * 60_000, max: 10 });

// Cotação do carrinho (e do frete, se vier o CEP): pública, usada para exibir o total real antes do pagamento.
router.post("/checkout/quote", quoteLimiter, async (req, res) => {
  const { items, postalCode } = parse(quoteSchema, req.body);
  res.json(await checkout.quote(items, postalCode));
});

// ---------- Checkout ----------
router.post("/checkout", checkoutLimiter, requireAuth, async (req, res) => {
  res.status(201).json(await checkout.checkout(req.user!.id, parse(checkoutSchema, req.body)));
});

// ---------- Endereços ----------
router.get("/addresses", requireAuth, async (req, res) => {
  res.json({ addresses: await addresses.listAddresses(req.user!.id) });
});

router.post("/addresses", requireAuth, async (req, res) => {
  res.status(201).json(await addresses.createAddress(req.user!.id, parse(addressSchema, req.body)));
});

router.delete("/addresses/:id", requireAuth, async (req, res) => {
  await addresses.deleteAddress(req.user!.id, param(req, "id"));
  res.status(204).end();
});

// ---------- Conta e privacidade (LGPD) ----------
router.patch("/account/profile", requireAuth, async (req, res) => {
  res.json(await account.updateProfile(req.user!.id, parse(profileSchema, req.body)));
});

router.post("/account/password", sensitiveLimiter, requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = parse(changePasswordSchema, req.body);
  res.json(await auth.changePassword(req.user!.id, currentPassword, newPassword));
});

router.get("/account/export", requireAuth, async (req, res) => {
  res.setHeader("Content-Disposition", 'attachment; filename="meus-dados-m3-technology.json"');
  res.json(await account.exportData(req.user!.id));
});

router.post("/account/delete", sensitiveLimiter, requireAuth, async (req, res) => {
  await account.deleteAccount(req.user!.id, parse(deleteAccountSchema, req.body).password);
  res.status(204).end();
});

// ---------- Pedidos ----------
router.get("/orders/me", requireAuth, async (req, res) => {
  res.json({ orders: await orders.listMyOrders(req.user!.id) });
});

router.get("/orders/:id", requireAuth, async (req, res) => {
  res.json(await orders.getOrderForCustomer(param(req, "id"), req.user!.id));
});

export default router;
