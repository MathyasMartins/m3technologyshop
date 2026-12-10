// Design: Tech Editorial Claro — o carrinho é persistente, leve e reversível.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "@/lib/api";

export type CartLine = {
  productId: string;
  quantity: number;
  product: Product;
};

type CartState = {
  items: CartLine[];
  add: (product: Product, quantity?: number) => void;
  remove: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (product, quantity = 1) =>
        set((state) => {
          if (product.stock <= 0) return state;
          const safeQuantity = Math.max(1, Math.floor(quantity));
          const maxStock = product.stock;
          const existing = state.items.find((item) => item.productId === product.id);

          if (existing) {
            return {
              items: state.items.map((item) =>
                item.productId === product.id
                  ? { ...item, product, quantity: Math.min(item.quantity + safeQuantity, maxStock) }
                  : item,
              ),
            };
          }

          return {
            items: [...state.items, { productId: product.id, quantity: Math.min(safeQuantity, maxStock), product }],
          };
        }),
      remove: (productId) =>
        set((state) => ({ items: state.items.filter((item) => item.productId !== productId) })),
      setQuantity: (productId, quantity) =>
        set((state) => ({
          items: state.items.map((item) => {
            if (item.productId !== productId) return item;
            const maxStock = Math.max(1, item.product.stock);
            return { ...item, quantity: Math.max(1, Math.min(Math.floor(quantity), maxStock)) };
          }),
        })),
      clear: () => set({ items: [] }),
    }),
    { name: "m3-cart" },
  ),
);

export const cartCount = (items: CartLine[]) => items.reduce((total, item) => total + item.quantity, 0);
export const cartTotal = (items: CartLine[]) =>
  items.reduce((total, item) => total + Number(item.product.price) * item.quantity, 0);
