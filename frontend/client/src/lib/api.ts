// Design: Tech Editorial Claro — transporte discreto, tipado e sem espalhar detalhes de autenticação pela UI.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3333";

export const tokenStore = {
  get: () => localStorage.getItem("m3_access_token"),
  set: (token: string) => localStorage.setItem("m3_access_token", token),
  clear: () => localStorage.removeItem("m3_access_token"),
};

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Não foi possível concluir a solicitação.");
  return payload as T;
}

export const api = {
  getProducts: (params = "") => apiFetch<{ products: Product[]; total?: number }>(`/products${params}`),
  getProduct: (id: string) => apiFetch<Product>(`/products/${id}`),
  login: (body: { email: string; password: string }) => apiFetch<{ token: string; user: User }>("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  register: (body: { name: string; email: string; password: string }) => apiFetch<{ token: string; user: User }>("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  processPayment: (body: unknown) => apiFetch<PaymentResult>("/process_payment", { method: "POST", body: JSON.stringify(body) }),
  getOrders: () => apiFetch<Order[]>("/orders/me"),
  getOrder: (id: string) => apiFetch<OrderDetail>(`/orders/${id}`),
  sendContact: (body: { name: string; email: string; subject: string; message: string }) => apiFetch<{ id: string }>("/contact", { method: "POST", body: JSON.stringify(body) }),
  getReviews: (productId: string) => apiFetch<{ reviews: Review[] }>(`/products/${productId}/reviews`),
  createReview: (productId: string, body: { rating: number; comment: string }) => apiFetch<{ review: Review; verifiedPurchase: true }>(`/products/${productId}/reviews`, { method: "POST", body: JSON.stringify(body) }),
};

export type User = { id: string; name: string; email: string; role?: string };
export type Product = { id: string; name: string; slug: string; sku: string; description: string; price: number | string; stock: number; isFeatured?: boolean; images?: { url: string; altText?: string }[]; categories?: { category?: { name: string } }[] };
export type Order = { id: string; orderNumber: string; totalAmount: number | string; paymentStatus: string; fulfillmentStatus: string; createdAt: string };
export type OrderItem = { productId: string; productName: string; productSku: string; unitPrice: number | string; quantity: number; lineTotal: number | string; product?: { id: string; slug: string; images?: { url: string; altText?: string }[] } };
export type OrderDetail = Order & { subtotal: number | string; shippingAmount: number | string; updatedAt: string; items: OrderItem[] };
export type PaymentResult = { orderId: string; orderNumber: string; paymentId?: string | null; paymentStatus: string; totalAmount: string };
export type Review = { id: string; rating: number; comment: string; createdAt: string; user: { id: string; name: string }; verifiedPurchase?: boolean };
