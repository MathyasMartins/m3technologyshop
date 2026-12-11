import { env } from "../config/env.js";
import { AppError } from "../lib/errors.js";

export type ShippingOption = {
  id: string;
  name: string;
  carrier: string;
  price: string;
  deliveryDays: number | null;
};

export type ShippableLine = {
  productId: string;
  productName: string;
  productSku: string;
  unitPrice: { toNumber(): number };
  quantity: number;
  weightGrams: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
};

type MelhorEnvioService = {
  id: number;
  name: string;
  custom_price?: string;
  price?: string;
  custom_delivery_time?: number;
  delivery_time?: number;
  error?: string;
  company?: { name?: string };
};

const BASE_URL = env.melhorEnvioSandbox ? "https://sandbox.melhorenvio.com.br" : "https://melhorenvio.com.br";
const UNAVAILABLE = "Não foi possível calcular o frete agora. Tente novamente em instantes.";

// A mesma cotação é reaproveitada por 15 min: o valor exibido no checkout é o valor cobrado,
// e trocar de endereço/voltar à página não gera chamadas repetidas.
const CACHE_TTL = 15 * 60_000;
const cache = new Map<string, { expiresAt: number; options: ShippingOption[] }>();

function flatRate(): ShippingOption[] {
  const price = env.shippingFlatAmount.toFixed(2);
  return [{ id: "flat", name: env.shippingFlatAmount > 0 ? "Entrega padrão" : "Frete grátis", carrier: "M³ Technology", price, deliveryDays: null }];
}

export async function quoteShipping(postalCode: string, lines: ShippableLine[]): Promise<ShippingOption[]> {
  if (!env.melhorEnvioToken) return flatRate();

  const missing = lines.find((line) => !line.weightGrams || !line.lengthCm || !line.widthCm || !line.heightCm);
  if (missing) {
    console.error(`[frete] produto ${missing.productSku} sem peso/medidas cadastrados no /admin.`);
    throw new AppError(422, `Não foi possível calcular o frete de "${missing.productName}". Fale com a loja.`);
  }

  const products = lines.map((line) => ({
    id: line.productId,
    width: line.widthCm!,
    height: line.heightCm!,
    length: line.lengthCm!,
    weight: line.weightGrams! / 1000,
    insurance_value: line.unitPrice.toNumber(),
    quantity: line.quantity,
  }));
  const body = { from: { postal_code: env.shippingOriginCep }, to: { postal_code: postalCode }, products };
  const cacheKey = JSON.stringify(body);
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.options;

  const response = await fetch(`${BASE_URL}/api/v2/me/shipment/calculate`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.melhorEnvioToken}`,
      "User-Agent": env.melhorEnvioUserAgent!,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  }).catch((error: unknown) => {
    console.error("[frete] falha de rede ao chamar o Melhor Envio:", error);
    throw new AppError(503, UNAVAILABLE);
  });

  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 300);
    if (response.status === 401) console.error("[frete] token do Melhor Envio inválido ou expirado. Gere um novo e atualize MELHORENVIO_TOKEN.");
    else console.error(`[frete] Melhor Envio respondeu HTTP ${response.status}: ${detail}`);
    if (response.status === 422) throw new AppError(422, "CEP de entrega inválido para cotação de frete.");
    throw new AppError(503, UNAVAILABLE);
  }

  const services = (await response.json()) as MelhorEnvioService[];
  // Serviços que não atendem o trecho voltam com "error" e sem preço: ficam de fora.
  const options = (Array.isArray(services) ? services : [])
    .filter((service) => !service.error && Number(service.custom_price ?? service.price) > 0)
    .map((service) => ({
      id: String(service.id),
      name: service.name,
      carrier: service.company?.name ?? "",
      price: Number(service.custom_price ?? service.price).toFixed(2),
      deliveryDays: service.custom_delivery_time ?? service.delivery_time ?? null,
    }))
    .sort((a, b) => Number(a.price) - Number(b.price));

  if (cache.size > 500) cache.clear();
  cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL, options });
  return options;
}
