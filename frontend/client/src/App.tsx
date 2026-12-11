// Design: Tech Editorial Claro — Swiss editorial B2B, canvas claro, sidebar petróleo, ciano M³ como sinal de ação.
import { useEffect, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Box, ChevronLeft, ChevronRight, CircleUserRound, Headphones, LayoutGrid, LogIn, LogOut, MapPin, Minus, Menu, Package, Plus, Search, Settings, ShieldCheck, ShoppingBag, SlidersHorizontal, Sparkles, Star, Trash2, Truck, X } from "lucide-react";
import { Toaster, toast } from "sonner";
import { api, fulfillmentStatusLabel, imageUrl, money, paymentStatusLabel, session, type Address, type Category, type Order, type OrderDetail, type Product, type Review } from "@/lib/api";
import { cartCount, cartTotal, useCart } from "@/stores/cart";
import { Logo } from "@/components/Logo";
import { AddressForm, formatAddress } from "@/components/AddressForm";
import { PixPayment } from "@/components/PixPayment";
import { CheckoutPage } from "@/pages/CheckoutPage";
import { AdminPage } from "@/pages/AdminPage";
import { ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from "@/pages/AuthPages";
import { PrivacyPolicy, ReturnsPolicy, TermsOfUse } from "@/pages/LegalPages";
import { AccountPrivacy } from "@/components/AccountPrivacy";
import { EmailVerificationNotice, useCurrentUser } from "@/components/EmailVerificationNotice";
import { LEGAL } from "@/legal/config";

const HERO_IMAGE = "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1800&q=85";
const PLACEHOLDER_IMAGE = HERO_IMAGE;

function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/verificar-email" element={<VerifyEmailPage />} />
        <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
        <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
        <Route path="/privacidade" element={<StoreShell><PrivacyPolicy /></StoreShell>} />
        <Route path="/termos" element={<StoreShell><TermsOfUse /></StoreShell>} />
        <Route path="/trocas-e-devolucoes" element={<StoreShell><ReturnsPolicy /></StoreShell>} />
        <Route path="/" element={<StoreShell><Home /></StoreShell>} />
        <Route path="/catalogo" element={<StoreShell><Catalog /></StoreShell>} />
        <Route path="/produto/:id" element={<StoreShell><ProductDetails /></StoreShell>} />
        <Route path="/carrinho" element={<StoreShell><CartPage /></StoreShell>} />
        <Route path="/checkout" element={<StoreShell><CheckoutPage /></StoreShell>} />
        <Route path="/contato" element={<StoreShell><Contact /></StoreShell>} />
        <Route path="/conta/pedidos/:id" element={<StoreShell><OrderDetails /></StoreShell>} />
        <Route path="/conta" element={<StoreShell><Account /></StoreShell>} />
        <Route path="/admin" element={<StoreShell><AdminPage /></StoreShell>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

const pageTitles: Record<string, string> = {
  "/": "Visão geral",
  "/catalogo": "catálogo",
  "/carrinho": "carrinho",
  "/checkout": "checkout",
  "/contato": "suporte",
  "/conta": "minha conta",
  "/admin": "administração",
  "/privacidade": "privacidade",
  "/termos": "termos de uso",
  "/trocas-e-devolucoes": "trocas e devoluções",
};

function StoreShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { items } = useCart();
  const location = useLocation();
  const user = session.user();
  const loggedIn = session.isLoggedIn();
  const nav = [
    { to: "/", label: "Visão geral", icon: LayoutGrid },
    { to: "/catalogo", label: "Catálogo", icon: Box },
    { to: "/conta", label: "Meus pedidos", icon: Package },
    { to: "/contato", label: "Suporte", icon: Headphones },
    ...(user?.role === "ADMIN" ? [{ to: "/admin", label: "Administração", icon: Settings }] : []),
  ];
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <div className="logo-slot"><Logo /></div>
          <div><strong>M³</strong><span>TECHNOLOGY</span></div>
        </div>
        <div className="sidebar-rule" />
        <p className="eyebrow sidebar-label">Navegação</p>
        <nav>
          {nav.map(({ to, label, icon: Icon }) => (
            <Link key={to} onClick={() => setMobileOpen(false)} className={location.pathname === to ? "active" : ""} to={to}>
              <Icon size={17} /><span>{label}</span>{location.pathname === to && <i />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {loggedIn ? (
            <Link className="account-mini" to="/conta" onClick={() => setMobileOpen(false)}>
              <CircleUserRound size={17} /><span>{user?.name?.split(" ")[0] || "Área do cliente"}</span><ChevronRight size={15} />
            </Link>
          ) : (
            <Link className="account-mini" to={`/login?next=${encodeURIComponent(location.pathname)}`} onClick={() => setMobileOpen(false)}>
              <LogIn size={17} /><span>Entrar</span><ChevronRight size={15} />
            </Link>
          )}
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Abrir menu"><Menu size={20} /></button>
          <div className="topbar-brand">
            <div className="logo-slot"><Logo /></div>
            <strong>M³</strong><span>TECHNOLOGY</span><b>/</b>
            <em>{pageTitles[location.pathname] ?? location.pathname.split("/")[1]}</em>
          </div>
          <div className="top-actions">
            <Link to="/catalogo" className="top-search"><Search size={17} /><span>Buscar produtos</span></Link>
            <Link to="/carrinho" className="cart-trigger" aria-label="Carrinho"><ShoppingBag size={19} /><b>{cartCount(items)}</b></Link>
          </div>
        </header>
        <main>{children}</main>
        <SiteFooter />
      </div>
    </div>
  );
}

// Identificação do fornecedor visível em todas as páginas (Decreto nº 7.962/2013, art. 2º).
function SiteFooter() {
  const { company } = LEGAL;
  return (
    <footer className="site-footer">
      <nav>
        <Link to="/termos">Termos de Uso</Link>
        <Link to="/privacidade">Política de Privacidade</Link>
        <Link to="/trocas-e-devolucoes">Trocas e devoluções</Link>
        <Link to="/contato">Atendimento</Link>
      </nav>
      <p>
        {company.legalName} · CNPJ {company.cnpj} · {company.address}
        <br />
        {company.email} · {company.phone}
      </p>
    </footer>
  );
}

function useProducts(params = "") {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    api.getProducts(params).then((data) => setProducts(data.products)).catch(() => setError(true));
  }, [params]);
  return { products, error };
}

function CatalogState({ products, error }: { products: Product[] | null; error: boolean }) {
  if (error) return <div className="no-orders"><p>Não foi possível carregar o catálogo agora. Tente novamente em instantes.</p></div>;
  if (!products) return <div className="no-orders"><p>Carregando produtos...</p></div>;
  if (!products.length) return <div className="no-orders"><Package size={25} /><p>Nenhum produto encontrado.</p></div>;
  return <ProductGrid products={products} />;
}

function Home() {
  const { products, error } = useProducts("?limit=12");
  const [query, setQuery] = useState("");
  const [params] = useSearchParams();
  useEffect(() => {
    if (params.get("conta") === "excluida") toast.success("Sua conta foi excluída. Enviamos uma confirmação para o seu e-mail.");
  }, [params]);
  const filtered = products?.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())) ?? null;
  return (
    <>
      <section className="hero">
        <img src={HERO_IMAGE} className="hero-image" alt="" />
        <div className="hero-overlay" />
        <div className="hero-copy">
          <div className="hero-kicker"><span /> M³ / HARDWARE STORE</div>
          <h1>Performance pronta<br /><em>para jogar.</em></h1>
          <p>Hardware selecionado para elevar seu setup, seu trabalho e seu próximo nível.</p>
          <div className="hero-actions">
            <Link to="/catalogo" className="button button-cyan">Explorar catálogo <ArrowRight size={17} /></Link>
            <Link to="/contato" className="text-link light">Fale com um especialista <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>
      <section className="home-content">
        <div className="section-heading">
          <div><p className="eyebrow">Curadoria de performance</p><h2>Peças que<br /><span>entregam mais.</span></h2></div>
          <Link to="/catalogo" className="text-link">Ver catálogo completo <ArrowRight size={15} /></Link>
        </div>
        <div className="feature-strip">
          <div><Sparkles size={19} /><strong>Hardware de confiança</strong><span>Peças escolhidas para render mais</span></div>
          <div><ShieldCheck size={19} /><strong>Compra segura</strong><span>Pagamento processado pelo Mercado Pago</span></div>
          <div><Truck size={19} /><strong>Entrega para todo o Brasil</strong><span>Acompanhe tudo na sua área do cliente</span></div>
        </div>
        <div className="catalog-head">
          <div><p className="eyebrow">Mais procurados</p><h3>Seu próximo upgrade.</h3></div>
          <div className="catalog-tools">
            <label><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar no catálogo" /></label>
            <Link to="/catalogo" className="icon-button" aria-label="Filtros"><SlidersHorizontal size={17} /></Link>
          </div>
        </div>
        <CatalogState products={filtered} error={error} />
      </section>
    </>
  );
}

function Catalog() {
  const { products, error } = useProducts("?limit=100");
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todos");
  useEffect(() => {
    api.getCategories().then((data) => setCategories(data.categories)).catch(() => setCategories([]));
  }, []);
  const inCategory = (p: Product, name: string) => p.categories?.some((c) => c.category?.name === name);
  const filtered = products?.filter((p) => (category === "Todos" || inCategory(p, category)) && `${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase())) ?? null;
  const names = ["Todos", ...categories.map((c) => c.name)];
  return (
    <section className="page-section">
      <div className="page-header">
        <div><p className="eyebrow">M³ / catálogo</p><h1>Hardware<br /><span>sem complicação.</span></h1></div>
        <p className="page-intro">Encontre peças, notebooks e eletrônicos para montar um setup que acompanha seu ritmo.</p>
      </div>
      <div className="catalog-layout">
        <aside className="filter-panel">
          <p className="eyebrow">Filtrar por</p>
          {names.map((c) => (
            <button className={category === c ? "filter-active" : ""} onClick={() => setCategory(c)} key={c}>
              {c}<span>{c === "Todos" ? products?.length ?? 0 : products?.filter((p) => inCategory(p, c)).length ?? 0}</span>
            </button>
          ))}
        </aside>
        <div className="catalog-results">
          <div className="results-toolbar">
            <span>{filtered ? `${filtered.length} itens encontrados` : "Carregando..."}</span>
            <label><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nome ou referência" /></label>
          </div>
          <CatalogState products={filtered} error={error} />
        </div>
      </div>
    </section>
  );
}

function ProductGrid({ products }: { products: Product[] }) {
  return <div className="product-grid">{products.map((product) => <ProductCard product={product} key={product.id} />)}</div>;
}

function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const image = product.images?.[0]?.url ? imageUrl(product.images[0].url, 600) : PLACEHOLDER_IMAGE;
  const available = product.stock > 0;
  return (
    <article className="product-card">
      <Link to={`/produto/${product.slug}`} className="product-image-wrap">
        <img src={image} alt={product.name} loading="lazy" />
        {product.isFeatured && <span className="product-tag">M³ PICK</span>}
        <span className="product-arrow"><ArrowRight size={17} /></span>
      </Link>
      <div className="product-meta">
        <span className="product-category">{product.categories?.[0]?.category?.name || "Tecnologia"}</span>
        <h4>{product.name}</h4>
        <p>{product.description}</p>
        <div className="product-proof">
          <span><i className="signal-dot" /> {available ? `${product.stock} em estoque` : "esgotado"}</span>
          <span>ref. {product.sku}</span>
        </div>
        <div className="product-footer">
          <strong>{money(product.price)}</strong>
          <button disabled={!available} onClick={() => { add(product); toast.success("Adicionado ao carrinho"); }} aria-label={`Adicionar ${product.name}`}><Plus size={17} /></button>
        </div>
      </div>
    </article>
  );
}

function ProductDetails() {
  const { id = "" } = useParams();
  const [product, setProduct] = useState<Product | null | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const { add } = useCart();
  useEffect(() => {
    setProduct(undefined);
    api.getProduct(id).then(setProduct).catch(() => setProduct(null));
  }, [id]);
  if (product === undefined) return <section className="page-section"><p className="muted">Carregando produto...</p></section>;
  if (product === null) {
    return (
      <section className="page-section empty-state">
        <Package size={28} /><h2>Produto não encontrado.</h2>
        <Link to="/catalogo" className="button button-primary">Voltar ao catálogo <ArrowRight size={16} /></Link>
      </section>
    );
  }
  const image = product.images?.[0]?.url ? imageUrl(product.images[0].url, 1200) : PLACEHOLDER_IMAGE;
  const available = product.stock > 0;
  return (
    <section className="pdp page-section">
      <Link className="back-link" to="/catalogo"><ChevronLeft size={16} /> voltar ao catálogo</Link>
      <div className="pdp-layout">
        <div className="pdp-gallery">
          <div className="gallery-main"><img src={image} alt={product.images?.[0]?.altText || product.name} /></div>
          <div className="gallery-caption"><span>Ref. {product.sku}</span><span><span className="signal-dot" /> {available ? "disponível" : "esgotado"}</span></div>
        </div>
        <div className="pdp-copy">
          <p className="eyebrow">{product.categories?.[0]?.category?.name || "Tecnologia"}</p>
          <h1>{product.name}</h1>
          <p className="pdp-description">{product.description}</p>
          <div className="pdp-divider" />
          <div className="pdp-price-label">investimento</div>
          {product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price) && <s className="muted">{money(product.compareAtPrice)}</s>}
          <div className="pdp-price">{money(product.price)}</div>
          <p className="installment">em até 12x no cartão ou à vista no PIX</p>
          {available ? (
            <div className="purchase-row">
              <div className="quantity">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Diminuir"><Minus size={15} /></button>
                <b>{quantity.toString().padStart(2, "0")}</b>
                <button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))} aria-label="Aumentar"><Plus size={15} /></button>
              </div>
              <button className="button button-primary" onClick={() => { add(product, quantity); toast.success("Produto adicionado ao carrinho"); }}>Adicionar ao carrinho <ShoppingBag size={16} /></button>
            </div>
          ) : (
            <p className="muted">Produto esgotado no momento. <Link className="text-link" to="/contato">Avise-me quando chegar</Link></p>
          )}
          <div className="trust-note"><ShieldCheck size={17} /><span>Compra protegida M³<br /><small>pagamento processado pelo Mercado Pago</small></span></div>
        </div>
      </div>
      <Reviews productId={product.id} />
    </section>
  );
}

function Stars({ rating, size = 13 }: { rating: number; size?: number }) {
  return <div className="review-stars">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} fill={i <= rating ? "currentColor" : "none"} />)}</div>;
}

function Reviews({ productId }: { productId: string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  useEffect(() => {
    api.getReviews(productId).then((data) => setReviews(data.reviews)).catch(() => setReviews([]));
  }, [productId]);
  return (
    <section className="reviews">
      <div>
        <p className="eyebrow">Experiência de compra</p>
        <h2>Avaliações<br /><span>da comunidade.</span></h2>
        {reviews.length ? (
          <div className="review-list">
            {reviews.map((review) => (
              <article className="review-item" key={review.id}>
                <div className="review-item-head"><strong>{review.user.name}</strong>{review.verifiedPurchase && <span className="verified-badge"><ShieldCheck size={12} /> Compra verificada</span>}</div>
                <Stars rating={review.rating} />
                <p>{review.comment}</p>
              </article>
            ))}
          </div>
        ) : <p className="muted">Ainda não há avaliações publicadas para este produto.</p>}
      </div>
      <div className="review-form">
        <span className="eyebrow">Comprou este produto?</span>
        <p className="muted">Avalie pela sua área do cliente, no detalhe do pedido, depois que ele for entregue.</p>
        <small className="review-helper"><ShieldCheck size={13} /> Publicamos apenas avaliações de compras aprovadas e entregues.</small>
      </div>
    </section>
  );
}

function CartPage() {
  const { items, remove, setQuantity } = useCart();
  const total = cartTotal(items);
  return (
    <section className="page-section cart-page">
      <div className="page-header compact">
        <div><p className="eyebrow">M³ / seu pedido</p><h1>Carrinho <span>de compras.</span></h1></div>
        <span className="cart-count-large">{cartCount(items).toString().padStart(2, "0")} itens</span>
      </div>
      {!items.length ? <EmptyState /> : (
        <div className="cart-layout">
          <div className="cart-lines">
            {items.map((item) => (
              <div className="cart-line" key={item.productId}>
                <img src={item.product.images?.[0]?.url ? imageUrl(item.product.images[0].url, 240) : PLACEHOLDER_IMAGE} alt="" />
                <div className="cart-line-info"><span className="product-category">{item.product.categories?.[0]?.category?.name || "Tecnologia"}</span><h3>{item.product.name}</h3><span>Ref. {item.product.sku}</span></div>
                <div className="quantity">
                  <button onClick={() => setQuantity(item.productId, item.quantity - 1)} aria-label="Diminuir"><Minus size={14} /></button>
                  <b>{item.quantity}</b>
                  <button onClick={() => setQuantity(item.productId, item.quantity + 1)} aria-label="Aumentar"><Plus size={14} /></button>
                </div>
                <strong>{money(Number(item.product.price) * item.quantity)}</strong>
                <button className="remove-button" onClick={() => remove(item.productId)} aria-label="Remover"><X size={17} /></button>
              </div>
            ))}
          </div>
          <aside className="summary-card">
            <p className="eyebrow">Resumo</p>
            <div><span>Subtotal</span><strong>{money(total)}</strong></div>
            <div><span>Entrega</span><span>calculada no checkout</span></div>
            <div className="summary-total"><span>Total estimado</span><strong>{money(total)}</strong></div>
            <Link to="/checkout" className="button button-primary full">Ir para checkout <ArrowRight size={16} /></Link>
            <p className="secure-line"><ShieldCheck size={14} /> checkout seguro</p>
          </aside>
        </div>
      )}
    </section>
  );
}

function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-brand"><div className="logo-slot"><Logo /></div><span>M³ / shopping workspace</span></div>
      <ShoppingBag size={31} />
      <h2>Seu carrinho está pronto para a primeira escolha.</h2>
      <p>Explore o catálogo e encontre o hardware certo para o seu próximo upgrade.</p>
      <Link to="/catalogo" className="button button-primary">Explorar catálogo <ArrowRight size={16} /></Link>
    </div>
  );
}

function RequireLogin({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  if (!session.isLoggedIn()) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return <>{children}</>;
}

function OrderDetails() {
  return <RequireLogin><OrderDetailsContent /></RequireLogin>;
}

function OrderDetailsContent() {
  const { id = "" } = useParams();
  const [order, setOrder] = useState<OrderDetail>();
  const [loading, setLoading] = useState(true);
  const load = () => api.getOrder(id).then(setOrder).catch((error) => toast.error((error as Error).message)).finally(() => setLoading(false));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  // Enquanto o PIX estiver pendente, atualiza sozinho.
  useEffect(() => {
    if (order?.payment?.pix == null) return;
    const timer = setInterval(load, 8000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.payment?.pix]);

  if (loading) return <section className="page-section"><p className="eyebrow">M³ / pedido</p><h1>Carregando pedido.</h1></section>;
  if (!order) return <section className="page-section empty-state"><Package size={28} /><h2>Não foi possível localizar este pedido.</h2><Link to="/conta" className="button button-primary">Voltar para minha conta <ArrowRight size={16} /></Link></section>;
  const delivered = order.paymentStatus === "APPROVED" && order.fulfillmentStatus === "DELIVERED";
  const address = order.shippingAddressSnapshot;
  return (
    <section className="page-section order-detail">
      <Link className="back-link" to="/conta"><ChevronLeft size={16} /> voltar para meus pedidos</Link>
      <div className="page-header compact">
        <div><p className="eyebrow">M³ / detalhe do pedido</p><h1>Pedido <span>{order.orderNumber}.</span></h1></div>
        <div className="order-detail-status">
          <span className={`status status-${order.fulfillmentStatus.toLowerCase()}`}>{fulfillmentStatusLabel[order.fulfillmentStatus] ?? order.fulfillmentStatus}</span>
          <small>{new Date(order.createdAt).toLocaleDateString("pt-BR")}</small>
        </div>
      </div>
      {order.payment?.pix && (
        <div className="payment-panel pix-pending">
          <p className="eyebrow">Pagamento pendente</p>
          <h2>Pague com PIX para confirmar seu pedido.</h2>
          <PixPayment pix={order.payment.pix} />
        </div>
      )}
      <div className="order-detail-grid">
        <div className="order-items-panel">
          <div className="order-panel-head"><div><p className="eyebrow">Itens comprados</p><h2>Confira seu pedido.</h2></div><span>{order.items.length.toString().padStart(2, "0")} itens</span></div>
          {order.items.map((item) => (
            <div className="order-item-detail" key={item.productId}>
              <img src={item.product?.images?.[0]?.url ? imageUrl(item.product.images[0].url, 240) : PLACEHOLDER_IMAGE} alt={item.product?.images?.[0]?.altText || item.productName} />
              <div className="order-item-copy"><span className="product-category">Ref. {item.productSku}</span><h3>{item.productName}</h3><p>{item.quantity} × {money(item.unitPrice)}</p></div>
              <strong>{money(item.lineTotal)}</strong>
              <OrderReviewItem productId={item.productId} productName={item.productName} canReview={delivered} />
            </div>
          ))}
        </div>
        <aside className="summary-card order-summary">
          <p className="eyebrow">Resumo do pedido</p>
          <div><span>Pagamento</span><strong>{paymentStatusLabel[order.paymentStatus] ?? order.paymentStatus}</strong></div>
          <div><span>Entrega</span><strong>{fulfillmentStatusLabel[order.fulfillmentStatus] ?? order.fulfillmentStatus}</strong></div>
          <div><span>Frete{order.shippingServiceName ? ` · ${order.shippingServiceName}` : ""}</span><strong>{Number(order.shippingAmount) > 0 ? money(order.shippingAmount) : "Grátis"}</strong></div>
          {order.shippingDeliveryDays != null && <div><span>Prazo estimado</span><strong>até {order.shippingDeliveryDays} dias úteis após o pagamento</strong></div>}
          <div className="summary-total"><span>Total</span><strong>{money(order.totalAmount)}</strong></div>
          {address && (
            <div className="order-address">
              <p className="eyebrow">Entregar para</p>
              <strong>{address.recipientName}</strong>
              {formatAddress(address).map((line) => <small key={line}>{line}</small>)}
            </div>
          )}
          <p className="secure-line"><ShieldCheck size={14} /> {delivered ? "avaliação liberada após entrega" : "a avaliação será liberada após a entrega"}</p>
        </aside>
      </div>
    </section>
  );
}

function OrderReviewItem({ productId, productName, canReview }: { productId: string; productName: string; canReview: boolean }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  if (!canReview) return <div className="review-locked"><ShieldCheck size={14} /><span>Avaliação disponível após a entrega.</span></div>;
  if (submitted) return <div className="review-submitted"><ShieldCheck size={14} /><span>Avaliação enviada<br /><small>Compra verificada</small></span></div>;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createReview(productId, { rating, comment });
      setSubmitted(true);
      toast.success("Avaliação enviada com compra verificada");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <form className="order-review-form" onSubmit={submit}>
      <span className="eyebrow">Avaliar {productName}</span>
      <div className="stars-input">{[1, 2, 3, 4, 5].map((i) => <button type="button" key={i} onClick={() => setRating(i)} className={i <= rating ? "star-on" : ""} aria-label={`${i} estrelas`}><Star size={16} fill="currentColor" /></button>)}</div>
      <textarea required value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Conte como foi sua experiência" />
      <button disabled={!rating || submitting} className="button button-outline">Enviar avaliação <ArrowRight size={14} /></button>
    </form>
  );
}

function Login() {
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/conta";
  if (session.isLoggedIn()) return <Navigate to={next} replace />;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const result = register
        ? await api.register({ ...form, acceptTerms, legalVersion: LEGAL.version })
        : await api.login({ email: form.email, password: form.password });
      session.start(result.token, result.user);
      toast.success(register ? `Conta criada. Enviamos um link de confirmação para ${result.user.email}.` : "Login realizado");
      navigate(next, { replace: true });
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="auth-page">
      <div className="auth-orbit orbit-one" /><div className="auth-orbit orbit-two" />
      <Link to="/" className="auth-brand"><div className="logo-slot"><Logo /></div><span>M³ <b>TECHNOLOGY</b></span></Link>
      <div className="auth-card">
        <div className="auth-card-head">
          <span className="eyebrow">acesso seguro</span>
          <h1>{register ? "Crie sua conta." : "Bem-vindo de volta."}</h1>
          <p>{register ? "Uma conta para comprar e acompanhar seus pedidos." : "Entre para comprar e consultar seus pedidos."}</p>
        </div>
        <form onSubmit={submit}>
          {register && <label>Nome completo<input required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Como podemos chamar você?" /></label>}
          <label>E-mail<input required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="voce@email.com" /></label>
          <label>Senha<input required type="password" minLength={register ? 8 : undefined} autoComplete={register ? "new-password" : "current-password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={register ? "mínimo de 8 caracteres" : "••••••••"} /></label>
          {register ? (
            <label className="checkbox terms-check">
              <input type="checkbox" required checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
              <span>Li e aceito os <Link to="/termos" target="_blank">Termos de Uso</Link> e a <Link to="/privacidade" target="_blank">Política de Privacidade</Link>.</span>
            </label>
          ) : (
            <Link className="forgot-link" to="/esqueci-senha">Esqueci minha senha</Link>
          )}
          <button className="button button-cyan full" disabled={submitting}>{submitting ? "Aguarde..." : register ? "Criar conta" : "Entrar na conta"} <ArrowRight size={16} /></button>
        </form>
        <div className="auth-switch">{register ? "Já tem uma conta?" : "Ainda não tem conta?"} <button onClick={() => setRegister(!register)}>{register ? "Entrar" : "Criar conta"}</button></div>
      </div>
      <div className="auth-footer"><span>© {new Date().getFullYear()} M³ Technology</span><Link to="/privacidade">privacidade</Link></div>
    </div>
  );
}

function Account() {
  return <RequireLogin><AccountContent /></RequireLogin>;
}

function AccountContent() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addingAddress, setAddingAddress] = useState(false);
  const [user, setUser] = useCurrentUser();
  useEffect(() => {
    api.getOrders().then((data) => setOrders(data.orders)).catch(() => setOrders([]));
    api.getAddresses().then((data) => setAddresses(data.addresses)).catch(() => setAddresses([]));
  }, []);
  const logout = () => {
    session.end();
    window.location.assign("/");
  };
  const removeAddress = async (id: string) => {
    try {
      await api.deleteAddress(id);
      setAddresses((current) => current.filter((a) => a.id !== id));
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  return (
    <section className="page-section account-page">
      <div className="page-header compact">
        <div><p className="eyebrow">M³ / área do cliente</p><h1>Olá, <span>{user?.name?.split(" ")[0] || "cliente"}.</span></h1></div>
        <button className="text-link" onClick={logout}><LogOut size={15} /> sair</button>
      </div>
      <EmailVerificationNotice user={user} />
      <div className="account-grid">
        <div className="account-main">
          <div className="account-section-title"><div><p className="eyebrow">Histórico</p><h2>Seus pedidos</h2></div><span>{(orders?.length ?? 0).toString().padStart(2, "0")} registros</span></div>
          {orders === null ? <p className="muted">Carregando...</p> : orders.length ? orders.map((o) => (
            <Link className="order-row" key={o.id} to={`/conta/pedidos/${o.id}`}>
              <div><strong>{o.orderNumber}</strong><span>{new Date(o.createdAt).toLocaleDateString("pt-BR")}</span></div>
              <span className={`status status-${o.paymentStatus.toLowerCase()}`}>{o.paymentStatus === "APPROVED" ? fulfillmentStatusLabel[o.fulfillmentStatus] : paymentStatusLabel[o.paymentStatus]}</span>
              <strong>{money(o.totalAmount)}</strong>
              <ChevronRight size={16} />
            </Link>
          )) : (
            <div className="no-orders"><Package size={25} /><p>Seu histórico aparecerá aqui após a primeira compra.</p><Link to="/catalogo" className="text-link">Explorar catálogo <ArrowRight size={15} /></Link></div>
          )}

          <div className="account-section-title account-addresses"><div><p className="eyebrow">Entrega</p><h2>Seus endereços</h2></div>{!addingAddress && <button className="text-link" onClick={() => setAddingAddress(true)}><Plus size={14} /> novo endereço</button>}</div>
          {addingAddress && (
            <div className="payment-panel">
              <AddressForm defaultName={user?.name} onSaved={(address) => { setAddresses((current) => [address, ...current.map((a) => ({ ...a, isDefault: address.isDefault ? false : a.isDefault }))]); setAddingAddress(false); }} onCancel={() => setAddingAddress(false)} />
            </div>
          )}
          {addresses.map((address) => (
            <div className="address-option" key={address.id}>
              <MapPin size={16} />
              <span><strong>{address.recipientName}{address.isDefault ? " · padrão" : ""}</strong>{formatAddress(address).map((line) => <small key={line}>{line}</small>)}</span>
              <button className="icon-button" onClick={() => removeAddress(address.id)} aria-label="Remover endereço"><Trash2 size={15} /></button>
            </div>
          ))}

          {user && <AccountPrivacy user={user} onUserChange={setUser} />}
        </div>
        <aside className="account-aside">
          <div className="profile-card"><div className="avatar">{user?.name?.slice(0, 1) || "M"}</div><span className="eyebrow">perfil ativo</span><h3>{user?.name || "Cliente M³"}</h3><p>{user?.email}</p><div className="profile-line"><ShieldCheck size={15} /> {user?.emailVerifiedAt ? "e-mail confirmado" : "e-mail não confirmado"}</div></div>
          <div className="help-card"><Headphones size={20} /><p className="eyebrow">precisa de ajuda?</p><h3>Fale com o suporte M³.</h3><Link to="/contato" className="text-link light">Abrir atendimento <ArrowRight size={14} /></Link></div>
        </aside>
      </div>
    </section>
  );
}

function Contact() {
  const user = session.user();
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ name: user?.name ?? "", email: user?.email ?? "", subject: "", message: "" });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.sendContact(form);
      setSent(true);
      toast.success("Mensagem enviada");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSending(false);
    }
  };
  return (
    <section className="page-section contact-page">
      <div className="contact-intro">
        <p className="eyebrow">M³ / suporte</p>
        <h1>Uma conversa<br /><span>bem direcionada.</span></h1>
        <p>Conte o que você precisa. Nossa equipe responde com contexto, não com roteiro.</p>
        <div className="contact-rail"><div><span className="eyebrow">tempo médio</span><strong>até 1 dia útil</strong></div><div><span className="eyebrow">canal</span><strong>especialista M³</strong></div></div>
      </div>
      {sent ? (
        <div className="contact-sent"><div className="success-mark"><Headphones size={28} /></div><h2>Recebemos sua mensagem.</h2><p>O time M³ vai retornar no e-mail informado.</p><Link to="/" className="text-link">voltar para a loja <ArrowRight size={15} /></Link></div>
      ) : (
        <form className="contact-form" onSubmit={submit}>
          <label>Seu nome<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nome completo" /></label>
          <label>E-mail<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="voce@email.com" /></label>
          <label>Assunto<select required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}><option value="">Selecione uma opção</option><option>Sobre um produto</option><option>Meu pedido</option><option>Trocas e devoluções</option><option>Privacidade e dados pessoais</option><option>Parceria</option><option>Outro assunto</option></select></label>
          <label>Mensagem<textarea required minLength={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Como podemos ajudar?" /></label>
          <button className="button button-primary" disabled={sending}>{sending ? "Enviando..." : "Enviar mensagem"} <ArrowRight size={16} /></button>
        </form>
      )}
    </section>
  );
}

export default App;
