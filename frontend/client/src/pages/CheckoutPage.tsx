import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowRight, Clock, MapPin, Plus, ShieldCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import { Payment, initMercadoPago } from "@mercadopago/sdk-react";
import { api, money, session, type Address, type CheckoutPayment, type CheckoutResult, type Quote } from "@/lib/api";
import { useCart } from "@/stores/cart";
import { AddressForm, formatAddress } from "@/components/AddressForm";
import { PixPayment } from "@/components/PixPayment";
import { EmailVerificationNotice, useCurrentUser } from "@/components/EmailVerificationNotice";

const PUBLIC_KEY = import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY as string | undefined;
if (PUBLIC_KEY) initMercadoPago(PUBLIC_KEY, { locale: "pt-BR" });

type BrickSubmit = {
  paymentType: string;
  formData: {
    token?: string;
    payment_method_id: string;
    installments?: number;
    payer?: { email?: string; identification?: { type: string; number: string } };
  };
};

function toCheckoutPayment({ paymentType, formData }: BrickSubmit, fallbackEmail: string): CheckoutPayment {
  const payer = {
    email: formData.payer?.email || fallbackEmail,
    ...(formData.payer?.identification?.number ? { identification: formData.payer.identification } : {}),
  };
  if (paymentType === "bank_transfer") return { type: "bank_transfer", methodId: "pix", payer };
  if (!formData.token) throw new Error("Não foi possível validar o cartão. Confira os dados e tente novamente.");
  return {
    type: paymentType === "creditCard" ? "credit_card" : "debit_card",
    methodId: formData.payment_method_id,
    token: formData.token,
    installments: formData.installments ?? 1,
    payer,
  };
}

export function CheckoutPage() {
  const { items, clear } = useCart();
  const [user] = useCurrentUser();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [shippingId, setShippingId] = useState("");
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [addressId, setAddressId] = useState("");
  const [addingAddress, setAddingAddress] = useState(false);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [brickKey, setBrickKey] = useState(0);
  const idempotencyKey = useRef(crypto.randomUUID());
  const cartKey = items.map((item) => `${item.productId}:${item.quantity}`).join(",");
  const loggedIn = session.isLoggedIn();

  const selectedAddress = addresses?.find((address) => address.id === addressId);
  const postalCode = selectedAddress?.postalCode;

  // Subtotal e opções de frete calculados pelo servidor (preço, estoque e CEP atuais).
  useEffect(() => {
    if (!loggedIn || !items.length || result) return;
    setQuote(null);
    setQuoteError(null);
    api
      .quote(
        items.map(({ productId, quantity }) => ({ productId, quantity })),
        postalCode,
      )
      .then((data) => {
        setQuote(data);
        // Mantém a escolha se ela ainda existir; senão, sugere a opção mais barata.
        setShippingId((current) => (data.shippingOptions?.some((option) => option.id === current) ? current : data.shippingOptions?.[0]?.id ?? ""));
      })
      .catch((error) => setQuoteError((error as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey, loggedIn, postalCode]);

  useEffect(() => {
    if (!loggedIn) return;
    api
      .getAddresses()
      .then(({ addresses }) => {
        setAddresses(addresses);
        const preferred = addresses.find((address) => address.isDefault) ?? addresses[0];
        if (preferred) setAddressId(preferred.id);
        else setAddingAddress(true);
      })
      .catch((error) => toast.error((error as Error).message));
  }, [loggedIn]);

  // PIX: acompanha o pedido até o pagamento ser confirmado pelo webhook.
  useEffect(() => {
    if (result?.status !== "PENDING") return;
    const timer = setInterval(async () => {
      try {
        const order = await api.getOrder(result.orderId);
        if (order.paymentStatus === "APPROVED") setResult((current) => current && { ...current, status: "APPROVED", pix: null });
        if (order.paymentStatus === "CANCELLED" || order.paymentStatus === "REJECTED") {
          setResult((current) => current && { ...current, status: "CANCELLED", pix: null });
        }
      } catch {
        /* tenta de novo no próximo ciclo */
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [result?.status, result?.orderId]);

  if (!loggedIn) return <Navigate to="/login?next=/checkout" replace />;
  if (!items.length && !result) return <Navigate to="/carrinho" replace />;
  if (result) return <CheckoutResultView result={result} />;

  const retryWithNewKey = () => {
    idempotencyKey.current = crypto.randomUUID();
    setBrickKey((key) => key + 1); // token de cartão é de uso único: recria o formulário
  };

  const onSubmit = async (data: unknown) => {
    try {
      const payment = toCheckoutPayment(data as BrickSubmit, user?.email ?? "");
      const response = await api.checkout({
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
        addressId,
        shippingServiceId: shippingId,
        idempotencyKey: idempotencyKey.current,
        payment,
      });
      if (response.status === "REJECTED" || response.status === "CANCELLED") {
        toast.error("Pagamento recusado. Confira os dados ou tente outro cartão ou o PIX.");
        retryWithNewKey();
        return;
      }
      setResult(response);
      clear();
    } catch (error) {
      toast.error((error as Error).message);
      retryWithNewKey();
    }
  };

  const shipping = quote?.shippingOptions?.find((option) => option.id === shippingId);
  const total = quote && shipping ? Number(quote.subtotal) + Number(shipping.price) : null;
  const emailVerified = Boolean(user?.emailVerifiedAt);

  return (
    <section className="page-section checkout">
      <div className="page-header compact">
        <div>
          <p className="eyebrow">M³ / checkout seguro</p>
          <h1>
            Concluir <span>pedido.</span>
          </h1>
        </div>
        <div className="checkout-security">
          <ShieldCheck size={17} />
          <span>
            ambiente protegido
            <br />
            <small>Mercado Pago</small>
          </span>
        </div>
      </div>

      <EmailVerificationNotice user={user} reason="Para finalizar a compra, confirme seu e-mail pelo link que enviamos para" />
      <div className="checkout-layout">
        <div className="checkout-steps">
          <div className="payment-panel">
            <p className="eyebrow">01 / entrega</p>
            {addresses === null ? (
              <p className="muted">Carregando endereços...</p>
            ) : addingAddress ? (
              <AddressForm
                defaultName={user?.name}
                onSaved={(address) => {
                  setAddresses((current) => [address, ...(current ?? []).map((a) => ({ ...a, isDefault: address.isDefault ? false : a.isDefault }))]);
                  setAddressId(address.id);
                  setAddingAddress(false);
                }}
                onCancel={addresses.length ? () => setAddingAddress(false) : undefined}
              />
            ) : (
              <div className="address-list">
                {addresses.map((address) => (
                  <label key={address.id} className={`address-option ${address.id === addressId ? "selected" : ""}`}>
                    <input type="radio" name="address" checked={address.id === addressId} onChange={() => setAddressId(address.id)} />
                    <MapPin size={16} />
                    <span>
                      <strong>{address.recipientName}</strong>
                      {formatAddress(address).map((line) => (
                        <small key={line}>{line}</small>
                      ))}
                    </span>
                  </label>
                ))}
                <button type="button" className="text-link" onClick={() => setAddingAddress(true)}>
                  <Plus size={14} /> Novo endereço
                </button>
              </div>
            )}
          </div>

          <div className="payment-panel">
            <p className="eyebrow">02 / frete</p>
            {!selectedAddress ? (
              <p className="muted">Escolha o endereço para calcular o frete.</p>
            ) : quoteError ? null : !quote?.shippingOptions ? (
              <p className="muted">Calculando frete...</p>
            ) : !quote.shippingOptions.length ? (
              <p className="muted">Nenhuma transportadora atende este CEP no momento. Tente outro endereço ou fale com a loja.</p>
            ) : (
              <div className="address-list">
                {quote.shippingOptions.map((option) => (
                  <label key={option.id} className={`address-option ${option.id === shippingId ? "selected" : ""}`}>
                    <input type="radio" name="shipping" checked={option.id === shippingId} onChange={() => setShippingId(option.id)} />
                    <Truck size={16} />
                    <span>
                      <strong>{[option.carrier, option.name].filter(Boolean).join(" · ")}</strong>
                      <small>{option.deliveryDays != null ? `até ${option.deliveryDays} dias úteis após o pagamento` : "prazo informado após a confirmação"}</small>
                    </span>
                    <strong>{Number(option.price) > 0 ? money(option.price) : "Grátis"}</strong>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="payment-panel">
            <p className="eyebrow">03 / pagamento</p>
            {!PUBLIC_KEY ? (
              <p className="muted">Pagamentos indisponíveis no momento. (Configure VITE_MERCADOPAGO_PUBLIC_KEY.)</p>
            ) : quoteError ? (
              <div className="brick-placeholder">
                <p>{quoteError}</p>
                <Link to="/carrinho" className="button button-primary">
                  Revisar carrinho <ArrowRight size={16} />
                </Link>
              </div>
            ) : !selectedAddress ? (
              <p className="muted">Escolha ou cadastre um endereço de entrega para liberar o pagamento.</p>
            ) : total === null ? (
              <p className="muted">Escolha o frete para liberar o pagamento.</p>
            ) : !emailVerified ? (
              <p className="muted">Confirme seu e-mail para liberar o pagamento (veja o aviso acima).</p>
            ) : (
              <Payment
                key={`${brickKey}-${total.toFixed(2)}`}
                initialization={{ amount: Number(total.toFixed(2)), payer: { email: user?.email ?? "" } }}
                customization={{
                  paymentMethods: { creditCard: "all", debitCard: "all", bankTransfer: ["pix"], maxInstallments: 12 },
                  visual: { style: { theme: "default" } },
                }}
                onSubmit={onSubmit}
                onError={(error) => {
                  console.error(error);
                  toast.error("Não foi possível carregar o formulário de pagamento. Recarregue a página.");
                }}
              />
            )}
          </div>
        </div>

        <aside className="summary-card checkout-summary">
          <p className="eyebrow">Seu pedido</p>
          {(quote?.items ?? []).map((item) => (
            <div className="mini-line" key={item.productId}>
              <span>
                {item.quantity} × {item.productName}
              </span>
              <strong>{money(item.lineTotal)}</strong>
            </div>
          ))}
          {quote && (
            <>
              <div className="mini-line">
                <span>Subtotal</span>
                <strong>{money(quote.subtotal)}</strong>
              </div>
              <div className="mini-line">
                <span>Frete{shipping ? ` · ${[shipping.carrier, shipping.name].filter(Boolean).join(" ")}` : ""}</span>
                <strong>{shipping ? (Number(shipping.price) > 0 ? money(shipping.price) : "Grátis") : "a calcular"}</strong>
              </div>
              <div className="summary-total">
                <span>Total</span>
                <strong>{total !== null ? money(total) : "—"}</strong>
              </div>
            </>
          )}
          <p className="secure-line">
            <ShieldCheck size={14} /> os dados do cartão vão direto ao Mercado Pago
          </p>
        </aside>
      </div>
    </section>
  );
}

function CheckoutResultView({ result }: { result: CheckoutResult }) {
  const approved = result.status === "APPROVED" || result.status === "AUTHORIZED";
  const cancelled = result.status === "CANCELLED";

  return (
    <section className="success-state page-section">
      <div className="success-mark">{approved ? <ShieldCheck size={32} /> : <Clock size={32} />}</div>
      <p className="eyebrow">M³ / pedido {result.orderNumber}</p>
      {approved ? (
        <>
          <h1>
            Pagamento
            <br />
            <span>aprovado.</span>
          </h1>
          <p>Recebemos seu pagamento de {money(result.totalAmount)}. Você acompanha a entrega na sua área do cliente.</p>
        </>
      ) : cancelled ? (
        <>
          <h1>
            Pagamento
            <br />
            <span>não concluído.</span>
          </h1>
          <p>O prazo do PIX expirou ou o pagamento foi cancelado. Faça um novo pedido quando quiser.</p>
        </>
      ) : result.pix ? (
        <>
          <h1>
            Pague com
            <br />
            <span>PIX.</span>
          </h1>
          <p>Total: {money(result.totalAmount)}. Esta página atualiza sozinha quando o pagamento for confirmado.</p>
          <PixPayment pix={result.pix} />
        </>
      ) : (
        <>
          <h1>
            Pagamento
            <br />
            <span>em análise.</span>
          </h1>
          <p>O Mercado Pago está analisando o pagamento. Você recebe a atualização na sua área do cliente.</p>
        </>
      )}
      <Link to={`/conta/pedidos/${result.orderId}`} className="button button-primary">
        Acompanhar pedido <ArrowRight size={16} />
      </Link>
    </section>
  );
}
