import { Router, type Request } from "express";
import { requireAdmin, requireAuth } from "../middlewares/auth.middleware.js";
import * as products from "../services/product.service.js";
import * as orders from "../services/order.service.js";
import * as contact from "../services/contact.service.js";
import { createUploadSignature } from "../lib/cloudinary.js";
import { messageStatusSchema, orderStatusSchema, parse, productInputSchema, productUpdateSchema } from "../validators/index.js";

const router = Router();
const param = (req: Request, name: string) => String(req.params[name]);
const query = (req: Request, name: string) => (typeof req.query[name] === "string" ? (req.query[name] as string) : undefined);

router.use("/admin", requireAuth, requireAdmin);

// ---------- Produtos ----------
router.get("/admin/products", async (_req, res) => {
  res.json({ products: await products.adminListProducts() });
});

router.post("/admin/products", async (req, res) => {
  res.status(201).json(await products.createProduct(parse(productInputSchema, req.body)));
});

router.patch("/admin/products/:id", async (req, res) => {
  res.json(await products.updateProduct(param(req, "id"), parse(productUpdateSchema, req.body)));
});

// Assinatura para o navegador enviar a imagem direto ao Cloudinary.
router.post("/admin/uploads/signature", (_req, res) => {
  res.json(createUploadSignature());
});

// ---------- Pedidos ----------
router.get("/admin/orders", async (req, res) => {
  res.json({
    orders: await orders.adminListOrders({
      paymentStatus: query(req, "paymentStatus"),
      fulfillmentStatus: query(req, "fulfillmentStatus"),
    }),
  });
});

router.patch("/admin/orders/:id", async (req, res) => {
  await orders.adminUpdateFulfillment(param(req, "id"), parse(orderStatusSchema, req.body).fulfillmentStatus);
  res.status(204).end();
});

// ---------- Mensagens de contato ----------
router.get("/admin/messages", async (_req, res) => {
  res.json({ messages: await contact.adminListMessages() });
});

router.patch("/admin/messages/:id", async (req, res) => {
  await contact.adminUpdateMessageStatus(param(req, "id"), parse(messageStatusSchema, req.body).status);
  res.status(204).end();
});

export default router;
