import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import paymentRoutes from "./routes/payment.routes.js";
import webhookRoutes from "./routes/webhook.routes.js";
import reviewRoutes from "./routes/review.routes.js";
import orderRoutes from "./routes/order.routes.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  }),
);
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use(paymentRoutes);
app.use(webhookRoutes);
app.use(reviewRoutes);
app.use(orderRoutes);

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);

  if (error && typeof error === "object" && "statusCode" in error && typeof error.statusCode === "number") {
    res.status(error.statusCode).json({ error: error instanceof Error ? error.message : "Solicitação recusada." });
    return;
  }

  if (error instanceof SyntaxError) {
    res.status(400).json({ error: "JSON inválido" });
    return;
  }

  res.status(500).json({ error: "Erro interno do servidor" });
};

app.use(errorHandler);

export default app;
