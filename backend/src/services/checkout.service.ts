import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { MercadoPagoError } from "mercadopago";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { mercadoPagoOrders } from "../lib/mercado-pago.js";
import { AppError, badRequest, conflict } from "../lib/errors.js";
import type { CheckoutInput } from "../validators/index.js";
import { extractPix, syncPaymentFromProvider, type ProviderOrder } from "./payment-sync.service.js";

type CartItem = { productId: string; quantity: number };

const money = (value: Prisma.Decimal) => value.toDecimalPlaces(2);

function mergeItems(items: CartItem[]) {
  const quantities = new Map<string, number>();
  for (const item of items) quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  return [...quantities.entries()].map(([productId, quantity]) => ({ productId, quantity }));
}

/** Calcula o carrinho com preços e estoque do banco (nunca confia no navegador). */
export async function priceCart(rawItems: CartItem[]) {
  const items = mergeItems(rawItems);
  const products = await prisma.product.findMany({
    where: { id: { in: items.map((item) => item.productId) }, isActive: true },
    include: { images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 } },
  });
  const byId = new Map(products.map((product) => [product.id, product]));

  const lines = items.map(({ productId, quantity }) => {
    const product = byId.get(productId);
    if (!product) throw badRequest("Um dos produtos do carrinho não está mais disponível. Remova-o e tente novamente.");
    if (product.stock < quantity) {
      throw badRequest(
        product.stock > 0
          ? `Restam apenas ${product.stock} unidade(s) de ${product.name}.`
          : `${product.name} está esgotado.`,
      );
    }
    return {
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      imageUrl: product.images[0]?.url ?? null,
      unitPrice: money(product.price),
      quantity,
      lineTotal: money(product.price.mul(quantity)),
    };
  });

  const subtotal = money(lines.reduce((sum, line) => sum.add(line.lineTotal), new Prisma.Decimal(0)));
  const shipping = money(new Prisma.Decimal(env.shippingFlatAmount));
  const total = money(subtotal.add(shipping));
  return { lines, subtotal, shipping, total };
}

export async function quote(items: CartItem[]) {
  const cart = await priceCart(items);
  return {
    items: cart.lines.map((line) => ({ ...line, unitPrice: line.unitPrice.toFixed(2), lineTotal: line.lineTotal.toFixed(2) })),
    subtotal: cart.subtotal.toFixed(2),
    shipping: cart.shipping.toFixed(2),
    total: cart.total.toFixed(2),
  };
}

type PaymentWithOrder = Prisma.PaymentGetPayload<{ include: { order: true } }>;

function toResult(payment: PaymentWithOrder) {
  return {
    orderId: payment.orderId,
    orderNumber: payment.order.orderNumber,
    status: payment.status,
    statusDetail: payment.statusDetail,
    totalAmount: payment.order.totalAmount.toFixed(2),
    pix: payment.status === "PENDING" ? extractPix(payment.rawResponse) : null,
  };
}

function describeProviderError(error: MercadoPagoError) {
  const causes = Array.isArray(error.causes) ? error.causes : [];
  return [`HTTP ${error.status}`, error.error, error.message, ...causes.map((cause) => JSON.stringify(cause))]
    .filter(Boolean)
    .join(" | ")
    .slice(0, 500);
}

export async function checkout(userId: string, input: CheckoutInput) {
  // Reenvio do mesmo checkout (duplo clique, rede instável): devolve o resultado já registrado.
  const existing = await prisma.payment.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    include: { order: true },
  });
  if (existing) {
    if (existing.order.userId !== userId) throw conflict("Requisição de pagamento inválida.");
    return toResult(existing);
  }

  const [address, cart] = await Promise.all([
    prisma.address.findFirst({ where: { id: input.addressId, userId } }),
    priceCart(input.items),
  ]);
  if (!address) throw badRequest("Selecione um endereço de entrega válido.");

  const orderNumber = `M3-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`;

  const order = await prisma.order.create({
    data: {
      orderNumber,
      userId,
      addressId: address.id,
      subtotal: cart.subtotal,
      shippingAmount: cart.shipping,
      discountAmount: new Prisma.Decimal(0),
      totalAmount: cart.total,
      shippingAddressSnapshot: {
        recipientName: address.recipientName,
        street: address.street,
        number: address.number,
        complement: address.complement,
        neighborhood: address.neighborhood,
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
        country: address.country,
      },
      items: {
        create: cart.lines.map(({ imageUrl: _image, ...line }) => line),
      },
      payments: {
        create: {
          idempotencyKey: input.idempotencyKey,
          transactionAmount: cart.total,
          paymentType: input.payment.type,
          status: "CREATED",
        },
      },
    },
    include: { payments: true },
  });
  const payment = order.payments[0];
  const amount = cart.total.toFixed(2);

  const paymentMethod =
    input.payment.type === "bank_transfer"
      ? { id: "pix", type: "bank_transfer" }
      : {
          id: input.payment.methodId,
          type: input.payment.type,
          token: input.payment.token,
          installments: input.payment.installments,
          ...(env.statementDescriptor ? { statement_descriptor: env.statementDescriptor } : {}),
        };

  let providerOrder: ProviderOrder;
  try {
    providerOrder = await mercadoPagoOrders.create({
      body: {
        type: "online",
        processing_mode: "automatic",
        total_amount: amount,
        external_reference: orderNumber,
        description: `Pedido ${orderNumber}`,
        payer: {
          email: input.payment.payer.email,
          ...(input.payment.payer.identification ? { identification: input.payment.payer.identification } : {}),
        },
        transactions: { payments: [{ amount, payment_method: paymentMethod }] },
        items: cart.lines.map((line) => ({
          title: line.productName.slice(0, 250),
          unit_price: line.unitPrice.toFixed(2),
          quantity: line.quantity,
          external_code: line.productSku,
        })),
        shipment: {
          address: {
            zip_code: address.postalCode,
            street_name: address.street,
            street_number: address.number,
            neighborhood: address.neighborhood,
            city: address.city,
            state: address.state,
            ...(address.complement ? { complement: address.complement } : {}),
          },
        },
      },
      requestOptions: { idempotencyKey: input.idempotencyKey },
    });
  } catch (error) {
    const detail = error instanceof MercadoPagoError ? describeProviderError(error) : "provider_request_failed";
    console.error(`[pedido ${orderNumber}] falha ao criar order no Mercado Pago:`, detail);

    await prisma.$transaction([
      prisma.payment.update({ where: { id: payment.id }, data: { status: "REJECTED", statusDetail: detail.slice(0, 190) } }),
      prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: "REJECTED", fulfillmentStatus: "CANCELLED", cancelledAt: new Date() },
      }),
    ]);

    if (error instanceof MercadoPagoError && (error.status === 402 || error.status === 400 || error.status === 422)) {
      throw new AppError(402, "Pagamento recusado. Confira os dados ou tente outro meio de pagamento.");
    }
    throw new AppError(502, "Não foi possível processar o pagamento agora. Tente novamente em instantes.");
  }

  await syncPaymentFromProvider(payment.id, providerOrder);
  const updated = await prisma.payment.findUniqueOrThrow({ where: { id: payment.id }, include: { order: true } });
  return toResult(updated);
}
