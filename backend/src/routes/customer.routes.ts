import { Router, type Request } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { rateLimit } from "../middlewares/rate-limit.middleware.js";
import * as addresses from "../services/address.service.js";
import * as orders from "../services/order.service.js";
import * as checkout from "../services/checkout.service.js";
import { addressSchema, checkoutSchema, parse, quoteSchema } from "../validators/index.js";

const router = Router();
const param = (req: Request, name: string) => String(req.params[name]);
const checkoutLimiter = rateLimit({ name: "checkout", windowMs: 10 * 60_000, max: 15 });

// Cotação do carrinho: pública, usada para exibir o total real antes do pagamento.
router.post("/checkout/quote", async (req, res) => {
  res.json(await checkout.quote(parse(quoteSchema, req.body).items));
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

// ---------- Pedidos ----------
router.get("/orders/me", requireAuth, async (req, res) => {
  res.json({ orders: await orders.listMyOrders(req.user!.id) });
});

router.get("/orders/:id", requireAuth, async (req, res) => {
  res.json(await orders.getOrderForCustomer(param(req, "id"), req.user!.id));
});

export default router;
