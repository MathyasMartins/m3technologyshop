import { InvalidWebhookSignatureError, MercadoPagoError, SignatureFailureReason, WebhookSignatureValidator } from "mercadopago";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { mercadoPagoOrders } from "../lib/mercado-pago.js";
import { AppError } from "../lib/errors.js";
import { syncPaymentFromProvider, type ProviderOrder } from "./payment-sync.service.js";

/**
 * Valida o x-signature com o validador oficial do SDK. A documentação geral do
 * Mercado Pago pede o data.id em minúsculas quando é alfanumérico (IDs de order
 * são, ex.: ORD01...), então a validação é tentada com o valor original e, se
 * não bater, em minúsculas. Ambas exigem a chave secreta.
 */
function isValidSignature(params: { signature?: string; requestId?: string; dataId: string }) {
  for (const dataId of new Set([params.dataId, params.dataId.toLowerCase()])) {
    try {
      WebhookSignatureValidator.validate({
        xSignature: params.signature,
        xRequestId: params.requestId,
        dataId,
        secret: env.mercadoPagoWebhookSecret,
      });
      return true;
    } catch (error) {
      if (error instanceof InvalidWebhookSignatureError && error.reason === SignatureFailureReason.SignatureMismatch) continue;
      return false;
    }
  }
  return false;
}

export async function processOrderNotification(params: {
  signature?: string;
  requestId?: string;
  dataId: string;
  type?: string;
}) {
  if (!params.dataId || !isValidSignature(params)) {
    throw new AppError(401, "Assinatura do webhook inválida.");
  }

  if (params.type && params.type !== "order") {
    return { processed: false, reason: `tipo ignorado: ${params.type}` };
  }

  // Nunca confia no corpo da notificação: consulta o estado real na API.
  let providerOrder: ProviderOrder;
  try {
    providerOrder = await mercadoPagoOrders.get({ id: params.dataId });
  } catch (error) {
    // 404: notificação de teste/simulação ou order de outra integração -> confirma e ignora.
    if (error instanceof MercadoPagoError && error.status === 404) {
      console.warn(`[webhook] order ${params.dataId} não existe no Mercado Pago; ignorada`);
      return { processed: false, reason: "order não encontrada no provedor" };
    }
    // Demais falhas (token inválido, instabilidade): responde erro para o Mercado Pago reenviar.
    console.error(`[webhook] falha ao consultar order ${params.dataId}:`, error instanceof Error ? error.message : error);
    throw new AppError(503, "Falha temporária ao consultar o pagamento.");
  }

  const payment =
    (providerOrder.id
      ? await prisma.payment.findUnique({ where: { providerPaymentId: providerOrder.id }, select: { id: true } })
      : null) ??
    (providerOrder.external_reference
      ? await prisma.payment.findFirst({
          where: { order: { orderNumber: providerOrder.external_reference } },
          orderBy: { createdAt: "desc" },
          select: { id: true },
        })
      : null);

  if (!payment) {
    console.warn(`[webhook] order ${providerOrder.id} sem pedido local correspondente`);
    return { processed: false, reason: "pedido local não encontrado" };
  }

  const result = await syncPaymentFromProvider(payment.id, providerOrder);
  return { processed: true, ...result };
}
