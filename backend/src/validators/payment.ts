import { z } from "zod";

export const processPaymentSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(100),
      }),
    )
    .min(1)
    .max(100),
  payment: z.object({
    token: z.string().min(1),
    installments: z.number().int().min(1).max(24),
    paymentMethodId: z.string().min(1),
    issuerId: z.union([z.string(), z.number()]).optional(),
    payer: z.object({
      email: z.string().email(),
      identification: z
        .object({
          type: z.string().min(1),
          number: z.string().min(1),
        })
        .optional(),
    }),
  }),
  addressId: z.string().min(1),
  idempotencyKey: z.string().uuid(),
});

export type ProcessPaymentInput = z.infer<typeof processPaymentSchema>;
