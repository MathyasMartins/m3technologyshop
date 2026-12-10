import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import { Prisma } from "@prisma/client";
import { env } from "./config/env.js";
import publicRoutes from "./routes/public.routes.js";
import customerRoutes from "./routes/customer.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import webhookRoutes from "./routes/webhook.routes.js";

const app = express();

// O Render fica atrás de um proxy: necessário para req.ip (limite de tentativas) ser o IP real.
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrls,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  }),
);
app.use(express.json({ limit: "200kb" }));

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use(webhookRoutes);
app.use(publicRoutes);
app.use(customerRoutes);
app.use(adminRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: "Rota não encontrada." });
});

const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  if (error && typeof error === "object" && "statusCode" in error && typeof error.statusCode === "number") {
    res.status(error.statusCode).json({ error: error instanceof Error ? error.message : "Solicitação recusada." });
    return;
  }

  if (error instanceof SyntaxError || (error as { type?: string })?.type === "entity.parse.failed") {
    res.status(400).json({ error: "JSON inválido." });
    return;
  }

  if ((error as { type?: string })?.type === "entity.too.large") {
    res.status(413).json({ error: "Requisição grande demais." });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    res.status(404).json({ error: "Recurso não encontrado." });
    return;
  }

  console.error(`[${req.method} ${req.path}]`, error);
  res.status(500).json({ error: "Erro interno do servidor." });
};

app.use(errorHandler);

export default app;
