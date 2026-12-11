// Design: Tech Editorial Claro — transporte discreto, tipado e sem espalhar detalhes de autenticação pela UI.
const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:3333").replace(/\/+$/, "");

const TOKEN_KEY = "m3_access_token";
const USER_KEY = "m3_user";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const session = {
  user: (): User | null => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
      return null;
    }
  },
  isLoggedIn: () => Boolean(tokenStore.get()),
  start: (token: string, user: User) => {
    tokenStore.set(token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  update: (user: User) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
  end: () => {
    tokenStore.clear();
    localStorage.removeItem(USER_KEY);
  },
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, "Sem conexão com o servidor. Verifique sua internet e tente novamente.");
  }

  // Sessão expirada: limpa o login local para a UI pedir novo acesso.
  if (response.status === 401 && token) session.end();

  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, payload.error || "Não foi possível concluir a solicitação.");
  return payload as T;
}

const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });
const patch = (body: unknown): RequestInit => ({ method: "PATCH", body: JSON.stringify(body) });

export const api = {
  // Catálogo
  getProducts: (params = "") => apiFetch<{ products: Product[]; total: number }>(`/products${params}`),
  getProduct: (idOrSlug: string) => apiFetch<Product>(`/products/${encodeURIComponent(idOrSlug)}`),
  getCategories: () => apiFetch<{ categories: Category[] }>("/categories"),
  getReviews: (productId: string) => apiFetch<{ reviews: Review[] }>(`/products/${productId}/reviews`),
  createReview: (productId: string, body: { rating: number; comment: string }) =>
    apiFetch<{ review: Review; verifiedPurchase: true }>(`/products/${productId}/reviews`, post(body)),

  // Conta
  login: (body: { email: string; password: string }) => apiFetch<{ token: string; user: User }>("/auth/login", post(body)),
  register: (body: { name: string; email: string; password: string; acceptTerms: boolean; legalVersion: string }) =>
    apiFetch<{ token: string; user: User }>("/auth/register", post(body)),
  me: () => apiFetch<User>("/auth/me"),
  verifyEmail: (token: string) => apiFetch<{ verified: true }>("/auth/verify-email", post({ token })),
  resendVerification: () => apiFetch<{ alreadyVerified: boolean }>("/auth/resend-verification", post({})),
  forgotPassword: (email: string) => apiFetch<{ message: string }>("/auth/forgot-password", post({ email })),
  resetPassword: (token: string, password: string) => apiFetch<{ message: string }>("/auth/reset-password", post({ token, password })),

  // Privacidade (LGPD)
  updateProfile: (body: { name?: string; phone?: string | null }) => apiFetch<User>("/account/profile", patch(body)),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    apiFetch<{ token: string; user: User }>("/account/password", post(body)),
  exportData: () => apiFetch<unknown>("/account/export"),
  deleteAccount: (password: string) => apiFetch<void>("/account/delete", post({ password })),
  getAddresses: () => apiFetch<{ addresses: Address[] }>("/addresses"),
  createAddress: (body: AddressInput) => apiFetch<Address>("/addresses", post(body)),
  deleteAddress: (id: string) => apiFetch<void>(`/addresses/${id}`, { method: "DELETE" }),
  getOrders: () => apiFetch<{ orders: Order[] }>("/orders/me"),
  getOrder: (id: string) => apiFetch<OrderDetail>(`/orders/${id}`),

  // Checkout
  quote: (items: CartItemInput[], postalCode?: string) => apiFetch<Quote>("/checkout/quote", post({ items, postalCode })),
  checkout: (body: CheckoutInput) => apiFetch<CheckoutResult>("/checkout", post(body)),

  // Suporte
  sendContact: (body: { name: string; email: string; subject: string; message: string }) =>
    apiFetch<{ id: string }>("/contact", post(body)),

  // Administração
  admin: {
    products: () => apiFetch<{ products: Product[] }>("/admin/products"),
    createProduct: (body: ProductInput) => apiFetch<Product>("/admin/products", post(body)),
    updateProduct: (id: string, body: Partial<ProductInput>) => apiFetch<Product>(`/admin/products/${id}`, patch(body)),
    orders: (query = "") => apiFetch<{ orders: AdminOrder[] }>(`/admin/orders${query}`),
    updateOrder: (id: string, fulfillmentStatus: string) => apiFetch<void>(`/admin/orders/${id}`, patch({ fulfillmentStatus })),
    uploadSignature: () => apiFetch<UploadSignature>("/admin/uploads/signature", post({})),
    messages: () => apiFetch<{ messages: ContactMessage[] }>("/admin/messages"),
    updateMessage: (id: string, status: string) => apiFetch<void>(`/admin/messages/${id}`, patch({ status })),
  },
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role?: "CUSTOMER" | "ADMIN";
  emailVerifiedAt?: string | null;
};
export type Category = { id: string; name: string; slug: string };
export type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  price: number | string;
  compareAtPrice?: number | string | null;
  stock: number;
  isActive?: boolean;
  isFeatured?: boolean;
  images?: { url: string; altText?: string | null }[];
  categories?: { category?: { name: string; slug?: string } }[];
  weightGrams?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
};
export type Address = {
  id: string;
  label?: string | null;
  recipientName: string;
  postalCode: string;
  street: string;
  number: string;
  complement?: string | null;
  neighborhood: string;
  city: string;
  state: string;
  isDefault: boolean;
};
export type AddressInput = Omit<Address, "id" | "isDefault"> & { isDefault?: boolean };
export type Order = {
  id: string;
  orderNumber: string;
  totalAmount: number | string;
  paymentStatus: string;
  fulfillmentStatus: string;
  createdAt: string;
};
export type OrderItem = {
  productId: string;
  productName: string;
  productSku: string;
  unitPrice: number | string;
  quantity: number;
  lineTotal: number | string;
  product?: { id: string; slug: string; images?: { url: string; altText?: string | null }[] };
};
export type PixData = { qrCode: string; qrCodeBase64: string | null; ticketUrl: string | null; expiresAt: string | null };
export type ShippingAddress = Partial<Omit<Address, "id" | "isDefault">>;
export type OrderDetail = Order & {
  subtotal: number | string;
  shippingAmount: number | string;
  shippingServiceName?: string | null;
  shippingDeliveryDays?: number | null;
  updatedAt: string;
  paidAt?: string | null;
  shippingAddressSnapshot?: ShippingAddress;
  items: OrderItem[];
  payment: { status: string; statusDetail?: string | null; paymentType?: string | null; installments?: number | null; pix: PixData | null } | null;
};
export type AdminOrder = OrderDetail & { user: { id: string; name: string; email: string; phone?: string | null } };
export type CartItemInput = { productId: string; quantity: number };
export type Quote = {
  items: (CartItemInput & { productName: string; productSku: string; imageUrl: string | null; unitPrice: string; lineTotal: string })[];
  subtotal: string;
  shippingOptions: ShippingOption[] | null;
};
export type ShippingOption = { id: string; name: string; carrier: string; price: string; deliveryDays: number | null };
export type CheckoutPayment =
  | {
      type: "credit_card" | "debit_card";
      methodId: string;
      token: string;
      installments: number;
      payer: { email: string; identification?: { type: string; number: string } };
    }
  | { type: "bank_transfer"; methodId: "pix"; payer: { email: string; identification?: { type: string; number: string } } };
export type CheckoutInput = {
  items: CartItemInput[];
  addressId: string;
  shippingServiceId: string;
  idempotencyKey: string;
  payment: CheckoutPayment;
};
export type CheckoutResult = {
  orderId: string;
  orderNumber: string;
  status: "CREATED" | "PENDING" | "APPROVED" | "AUTHORIZED" | "IN_PROCESS" | "REJECTED" | "CANCELLED" | "REFUNDED" | "CHARGEBACK";
  statusDetail?: string | null;
  totalAmount: string;
  pix: PixData | null;
};
export type Review = { id: string; rating: number; comment: string; createdAt: string; user: { id: string; name: string }; verifiedPurchase?: boolean };
export type ProductInput = {
  name: string;
  sku: string;
  slug?: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  isActive: boolean;
  isFeatured: boolean;
  category?: string;
  imageUrls: string[];
  weightGrams: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
};
export type UploadSignature = {
  uploadUrl: string;
  apiKey: string;
  signature: string;
  timestamp: string;
  folder: string;
  allowed_formats: string;
};
export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  createdAt: string;
};

/**
 * Imagens do Cloudinary saem otimizadas: formato automático (WebP/AVIF), qualidade automática
 * e largura máxima. URLs de outros sites ficam como estão.
 */
export function imageUrl(url: string, width = 800) {
  const marker = "/image/upload/";
  if (!url.startsWith("https://res.cloudinary.com/") || !url.includes(marker)) return url;
  return url.replace(marker, `${marker}f_auto,q_auto,c_limit,w_${width}/`);
}

export const money = (value: number | string) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value));

export const paymentStatusLabel: Record<string, string> = {
  CREATED: "Criado",
  PENDING: "Aguardando pagamento",
  PROCESSING: "Processando",
  IN_PROCESS: "Em análise",
  AUTHORIZED: "Autorizado",
  APPROVED: "Pago",
  REJECTED: "Recusado",
  CANCELLED: "Cancelado",
  REFUNDED: "Estornado",
  CHARGEBACK: "Contestado",
};

export const fulfillmentStatusLabel: Record<string, string> = {
  PENDING: "Pendente",
  CONFIRMED: "Confirmado",
  PROCESSING: "Em separação",
  SHIPPED: "Enviado",
  DELIVERED: "Entregue",
  CANCELLED: "Cancelado",
};
