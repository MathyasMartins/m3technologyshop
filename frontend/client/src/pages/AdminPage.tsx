import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Pencil, Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  api,
  fulfillmentStatusLabel,
  money,
  paymentStatusLabel,
  session,
  type AdminOrder,
  type ContactMessage,
  type Product,
  type ProductInput,
} from "@/lib/api";
import { formatAddress } from "@/components/AddressForm";
import { ImageUploader } from "@/components/ImageUploader";

type Tab = "products" | "orders" | "messages";

export function AdminPage() {
  const user = session.user();
  const [tab, setTab] = useState<Tab>("orders");

  if (!session.isLoggedIn()) return <Navigate to="/login?next=/admin" replace />;
  if (user?.role !== "ADMIN") return <Navigate to="/" replace />;

  return (
    <section className="page-section admin-page">
      <div className="page-header compact">
        <div>
          <p className="eyebrow">M³ / administração</p>
          <h1>
            Painel <span>da loja.</span>
          </h1>
        </div>
      </div>
      <div className="payment-tabs">
        {(
          [
            ["orders", "Pedidos"],
            ["products", "Produtos"],
            ["messages", "Mensagens"],
          ] as const
        ).map(([key, label]) => (
          <button key={key} className={tab === key ? "selected" : ""} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      {tab === "products" && <ProductsAdmin />}
      {tab === "orders" && <OrdersAdmin />}
      {tab === "messages" && <MessagesAdmin />}
    </section>
  );
}

// ---------------------------------------------------------------- Produtos
const emptyProduct: ProductInput = {
  name: "",
  sku: "",
  description: "",
  price: 0,
  compareAtPrice: null,
  stock: 0,
  isActive: true,
  isFeatured: false,
  category: "",
  imageUrls: [],
  weightGrams: null,
  lengthCm: null,
  widthCm: null,
  heightCm: null,
};

function toInput(product: Product): ProductInput {
  return {
    name: product.name,
    sku: product.sku,
    slug: product.slug,
    description: product.description,
    price: Number(product.price),
    compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
    stock: product.stock,
    isActive: product.isActive ?? true,
    isFeatured: product.isFeatured ?? false,
    category: product.categories?.[0]?.category?.name ?? "",
    imageUrls: product.images?.map((image) => image.url) ?? [],
    weightGrams: product.weightGrams ?? null,
    lengthCm: product.lengthCm ?? null,
    widthCm: product.widthCm ?? null,
    heightCm: product.heightCm ?? null,
  };
}

function ProductsAdmin() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [editing, setEditing] = useState<{ id?: string; data: ProductInput } | null>(null);

  const load = () =>
    api.admin
      .products()
      .then(({ products }) => setProducts(products))
      .catch((error) => toast.error((error as Error).message));
  useEffect(() => {
    load();
  }, []);

  if (editing) {
    return (
      <ProductForm
        initial={editing.data}
        productId={editing.id}
        onDone={() => {
          setEditing(null);
          load();
        }}
      />
    );
  }

  return (
    <div>
      <div className="admin-toolbar">
        <span className="muted">{products ? `${products.length} produto(s)` : "Carregando..."}</span>
        <button className="button button-primary" onClick={() => setEditing({ data: emptyProduct })}>
          Novo produto <Plus size={15} />
        </button>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Produto</th>
              <th>SKU</th>
              <th>Preço</th>
              <th>Estoque</th>
              <th>Situação</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {products?.map((product) => (
              <tr key={product.id}>
                <td>
                  <strong>{product.name}</strong>
                  <small>{product.categories?.[0]?.category?.name ?? "sem categoria"}</small>
                </td>
                <td>{product.sku}</td>
                <td>{money(product.price)}</td>
                <td className={product.stock <= 0 ? "danger" : ""}>{product.stock}</td>
                <td>
                  {product.isActive ? "Visível" : "Oculto"}
                  {product.isFeatured ? " · destaque" : ""}
                </td>
                <td>
                  <button className="icon-button" aria-label={`Editar ${product.name}`} onClick={() => setEditing({ id: product.id, data: toInput(product) })}>
                    <Pencil size={15} />
                  </button>
                </td>
              </tr>
            ))}
            {products?.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  Nenhum produto ainda. Clique em "Novo produto" para cadastrar o primeiro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProductForm({ initial, productId, onDone }: { initial: ProductInput; productId?: string; onDone: () => void }) {
  const [form, setForm] = useState(initial);
  const [images, setImages] = useState(initial.imageUrls);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload: ProductInput = {
      ...form,
      slug: form.slug || undefined,
      category: form.category?.trim() || "",
      compareAtPrice: form.compareAtPrice || null,
      imageUrls: images,
    };
    try {
      if (productId) await api.admin.updateProduct(productId, payload);
      else await api.admin.createProduct(payload);
      toast.success(productId ? "Produto atualizado" : "Produto cadastrado");
      onDone();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-grid admin-form" onSubmit={submit}>
      <h2 className="span-2">{productId ? "Editar produto" : "Novo produto"}</h2>
      <label className="span-2">
        Nome
        <input required value={form.name} onChange={(e) => set("name", e.target.value)} />
      </label>
      <label>
        SKU (código interno único)
        <input required value={form.sku} onChange={(e) => set("sku", e.target.value)} />
      </label>
      <label>
        Categoria
        <input list="admin-categories" value={form.category ?? ""} onChange={(e) => set("category", e.target.value)} placeholder="Ex.: Notebooks" />
        <datalist id="admin-categories">
          {["Notebooks", "Componentes", "Periféricos", "Eletrônicos"].map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
      </label>
      <label>
        Preço (R$)
        <input required type="number" min="0.01" step="0.01" value={form.price || ""} onChange={(e) => set("price", Number(e.target.value))} />
      </label>
      <label>
        Preço "de" (opcional, para promoção)
        <input type="number" min="0" step="0.01" value={form.compareAtPrice ?? ""} onChange={(e) => set("compareAtPrice", e.target.value ? Number(e.target.value) : null)} />
      </label>
      <label>
        Estoque
        <input required type="number" min="0" step="1" value={form.stock} onChange={(e) => set("stock", Number(e.target.value))} />
      </label>
      <label>
        Endereço na URL (opcional)
        <input value={form.slug ?? ""} onChange={(e) => set("slug", e.target.value)} placeholder="gerado a partir do nome" />
      </label>
      <label className="span-2">
        Descrição
        <textarea required rows={5} value={form.description} onChange={(e) => set("description", e.target.value)} />
      </label>
      <fieldset className="span-2 package-fields">
        <legend>Embalagem para o frete (produto já embalado)</legend>
        <label>
          Peso (g)
          <input required type="number" min="1" step="1" value={form.weightGrams ?? ""} onChange={(e) => set("weightGrams", e.target.value ? Number(e.target.value) : null)} placeholder="Ex.: 1500" />
        </label>
        <label>
          Comprimento (cm)
          <input required type="number" min="1" step="1" value={form.lengthCm ?? ""} onChange={(e) => set("lengthCm", e.target.value ? Number(e.target.value) : null)} />
        </label>
        <label>
          Largura (cm)
          <input required type="number" min="1" step="1" value={form.widthCm ?? ""} onChange={(e) => set("widthCm", e.target.value ? Number(e.target.value) : null)} />
        </label>
        <label>
          Altura (cm)
          <input required type="number" min="1" step="1" value={form.heightCm ?? ""} onChange={(e) => set("heightCm", e.target.value ? Number(e.target.value) : null)} />
        </label>
      </fieldset>
      <div className="span-2">
        <span className="field-label">Imagens (a primeira é a principal)</span>
        <ImageUploader value={images} onChange={setImages} onUploadingChange={setUploading} />
      </div>
      <label className="checkbox">
        <input type="checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} /> Visível na loja
      </label>
      <label className="checkbox">
        <input type="checkbox" checked={form.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} /> Destaque na página inicial
      </label>
      <div className="form-actions span-2">
        <button className="button button-primary" disabled={saving || uploading}>
          {saving ? "Salvando..." : uploading ? "Aguarde o envio das imagens..." : "Salvar produto"}
        </button>
        <button type="button" className="button button-outline" onClick={onDone}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- Pedidos
function OrdersAdmin() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [filter, setFilter] = useState("APPROVED");
  const [open, setOpen] = useState<string | null>(null);

  const load = () => {
    setOrders(null);
    api.admin
      .orders(filter ? `?paymentStatus=${filter}` : "")
      .then(({ orders }) => setOrders(orders))
      .catch((error) => toast.error((error as Error).message));
  };
  useEffect(load, [filter]);

  const updateStatus = async (order: AdminOrder, status: string) => {
    try {
      await api.admin.updateOrder(order.id, status);
      setOrders((current) => current?.map((o) => (o.id === order.id ? { ...o, fulfillmentStatus: status } : o)) ?? null);
      toast.success(`Pedido ${order.orderNumber}: ${fulfillmentStatusLabel[status]}`);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  return (
    <div>
      <div className="admin-toolbar">
        <label>
          Pagamento{" "}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="APPROVED">Pagos</option>
            <option value="PENDING">Aguardando pagamento</option>
            <option value="IN_PROCESS">Em análise</option>
            <option value="REJECTED">Recusados</option>
            <option value="">Todos</option>
          </select>
        </label>
        <button className="icon-button" onClick={load} aria-label="Atualizar">
          <RefreshCw size={15} />
        </button>
      </div>
      {!orders ? (
        <p className="muted">Carregando...</p>
      ) : !orders.length ? (
        <p className="muted">Nenhum pedido neste filtro.</p>
      ) : (
        orders.map((order) => (
          <div key={order.id} className="admin-order">
            <button className="admin-order-head" onClick={() => setOpen(open === order.id ? null : order.id)}>
              <strong>{order.orderNumber}</strong>
              <span>{new Date(order.createdAt).toLocaleString("pt-BR")}</span>
              <span>{order.user.name}</span>
              <span className={`status status-${order.paymentStatus.toLowerCase()}`}>{paymentStatusLabel[order.paymentStatus] ?? order.paymentStatus}</span>
              <strong>{money(order.totalAmount)}</strong>
            </button>
            {open === order.id && (
              <div className="admin-order-body">
                <div>
                  <p className="eyebrow">Itens</p>
                  {order.items.map((item) => (
                    <div className="mini-line" key={item.productId}>
                      <span>
                        {item.quantity} × {item.productName} <small>({item.productSku})</small>
                      </span>
                      <strong>{money(item.lineTotal)}</strong>
                    </div>
                  ))}
                  <div className="mini-line">
                    <span>Frete{order.shippingServiceName ? ` · ${order.shippingServiceName}` : ""}</span>
                    <strong>{money(order.shippingAmount)}</strong>
                  </div>
                </div>
                <div>
                  <p className="eyebrow">Entregar para</p>
                  <strong>{order.shippingAddressSnapshot?.recipientName}</strong>
                  {formatAddress(order.shippingAddressSnapshot ?? {}).map((line) => (
                    <small key={line}>{line}</small>
                  ))}
                  <p className="eyebrow">Cliente</p>
                  <small>
                    {order.user.name} · {order.user.email}
                    {order.user.phone ? ` · ${order.user.phone}` : ""}
                  </small>
                  <p className="eyebrow">Pagamento</p>
                  <small>
                    {paymentStatusLabel[order.paymentStatus]}
                    {order.payment?.paymentType ? ` · ${order.payment.paymentType}` : ""}
                    {order.payment?.installments ? ` · ${order.payment.installments}x` : ""}
                  </small>
                </div>
                <label>
                  Situação da entrega
                  <select value={order.fulfillmentStatus} onChange={(e) => updateStatus(order, e.target.value)}>
                    {Object.entries(fulfillmentStatusLabel).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Mensagens
const messageStatusLabel: Record<ContactMessage["status"], string> = {
  OPEN: "Nova",
  IN_PROGRESS: "Em atendimento",
  RESOLVED: "Resolvida",
  CLOSED: "Fechada",
};

function MessagesAdmin() {
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  useEffect(() => {
    api.admin
      .messages()
      .then(({ messages }) => setMessages(messages))
      .catch((error) => toast.error((error as Error).message));
  }, []);

  const update = async (message: ContactMessage, status: ContactMessage["status"]) => {
    try {
      await api.admin.updateMessage(message.id, status);
      setMessages((current) => current?.map((m) => (m.id === message.id ? { ...m, status } : m)) ?? null);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  if (!messages) return <p className="muted">Carregando...</p>;
  if (!messages.length) return <p className="muted">Nenhuma mensagem recebida.</p>;
  return (
    <div>
      {messages.map((message) => (
        <div key={message.id} className="admin-order admin-message">
          <div className="admin-order-head">
            <strong>{message.subject}</strong>
            <span>{new Date(message.createdAt).toLocaleString("pt-BR")}</span>
            <span>
              {message.name} · <a href={`mailto:${message.email}`}>{message.email}</a>
            </span>
            <select value={message.status} onChange={(e) => update(message, e.target.value as ContactMessage["status"])}>
              {Object.entries(messageStatusLabel).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <p className="admin-message-text">{message.message}</p>
        </div>
      ))}
    </div>
  );
}
