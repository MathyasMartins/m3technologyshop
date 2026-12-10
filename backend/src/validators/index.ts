import { z } from "zod";
import { badRequest } from "../lib/errors.js";

/** Valida e devolve os dados; em caso de erro lança 400 com a primeira mensagem. */
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw badRequest(issue?.message ?? "Dados inválidos.");
  }
  return result.data;
}

const email = z.string().trim().toLowerCase().email("Informe um e-mail válido.").max(254);
const id = z.string().trim().min(1).max(64);

// ---------- Auth ----------
export const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(120),
  email,
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres.").max(128),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Informe a senha.").max(128),
});

// ---------- Endereços ----------
export const addressSchema = z.object({
  label: z.string().trim().max(40).optional(),
  recipientName: z.string().trim().min(2, "Informe o nome de quem recebe.").max(120),
  postalCode: z
    .string()
    .transform((value) => value.replace(/\D/g, ""))
    .refine((value) => value.length === 8, "CEP deve ter 8 dígitos."),
  street: z.string().trim().min(2, "Informe a rua.").max(160),
  number: z.string().trim().min(1, "Informe o número.").max(20),
  complement: z.string().trim().max(80).optional(),
  neighborhood: z.string().trim().min(2, "Informe o bairro.").max(80),
  city: z.string().trim().min(2, "Informe a cidade.").max(80),
  state: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "UF deve ter 2 letras."),
  isDefault: z.boolean().optional(),
});

// ---------- Checkout ----------
const cartItems = z
  .array(z.object({ productId: id, quantity: z.number().int().min(1).max(100) }))
  .min(1, "Carrinho vazio.")
  .max(100);

export const quoteSchema = z.object({ items: cartItems });

const identification = z
  .object({ type: z.string().trim().min(1).max(20), number: z.string().trim().min(1).max(30) })
  .optional();

export const checkoutSchema = z.object({
  items: cartItems,
  addressId: id,
  idempotencyKey: z.string().uuid(),
  payment: z.discriminatedUnion("type", [
    z.object({
      type: z.enum(["credit_card", "debit_card"]),
      methodId: z.string().trim().min(1).max(40),
      token: z.string().trim().min(1).max(200),
      installments: z.number().int().min(1).max(36),
      payer: z.object({ email, identification }),
    }),
    z.object({
      type: z.literal("bank_transfer"),
      methodId: z.literal("pix"),
      payer: z.object({ email, identification }),
    }),
  ]),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

// ---------- Avaliações ----------
export const createReviewSchema = z.object({
  rating: z.number().int().min(1, "Escolha uma nota de 1 a 5.").max(5),
  comment: z.string().trim().min(1, "Escreva um comentário.").max(2000),
});

// ---------- Contato ----------
export const contactSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(120),
  email,
  subject: z.string().trim().min(1, "Escolha um assunto.").max(120),
  message: z.string().trim().min(5, "Escreva sua mensagem.").max(5000),
});

// ---------- Catálogo ----------
export const productQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  featured: z.enum(["true", "false"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(48),
  offset: z.coerce.number().int().min(0).default(0),
});

// ---------- Administração ----------
const money = z.coerce
  .number()
  .min(0, "Valor não pode ser negativo.")
  .max(9_999_999_999)
  .transform((value) => Math.round(value * 100) / 100);

export const productInputSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do produto.").max(160),
  sku: z.string().trim().min(1, "Informe o SKU.").max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug deve ter apenas letras minúsculas, números e hífens.")
    .max(160)
    .optional(),
  description: z.string().trim().min(1, "Informe a descrição.").max(10_000),
  price: money.refine((value) => value > 0, "O preço deve ser maior que zero."),
  compareAtPrice: money.nullable().optional(),
  stock: z.coerce.number().int().min(0, "Estoque não pode ser negativo.").max(1_000_000),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  category: z.string().trim().max(80).optional(),
  imageUrls: z.array(z.string().trim().url("URL de imagem inválida.").max(2000)).max(10).default([]),
});

export const productUpdateSchema = productInputSchema.partial();

export const orderStatusSchema = z.object({
  fulfillmentStatus: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]),
});

export const messageStatusSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]),
});
