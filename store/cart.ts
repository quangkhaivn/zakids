"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/**
 * Một dòng trong giỏ là một size + màu cụ thể: cùng mẫu áo nhưng size 90 và
 * size 100 là hai dòng riêng (bố mẹ hay mua cho hai bé cùng lúc).
 */
export type CartItem = {
  variantId: string;
  productId: string;
  name: string;
  slug: string;
  image: string | null;
  size: string;
  color: string;
  /** Giá tại thời điểm thêm vào giỏ; máy chủ luôn tính lại khi đặt hàng */
  price: number;
  quantity: number;
  /** Tồn kho của đúng size này */
  stock: number;
};

type CartState = {
  items: CartItem[];
  /** Cờ báo store đã đọc xong dữ liệu từ localStorage — tránh lệch nội dung khi render lần đầu */
  hydrated: boolean;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (variantId: string) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      hydrated: false,

      addItem: (item, quantity = 1) =>
        set((state) => {
          const existing = state.items.find(
            (line) => line.variantId === item.variantId,
          );

          if (existing) {
            return {
              items: state.items.map((line) =>
                line.variantId === item.variantId
                  ? {
                      ...line,
                      // Không cho vượt quá tồn kho của size đó
                      quantity: Math.min(line.quantity + quantity, item.stock),
                      price: item.price,
                      stock: item.stock,
                    }
                  : line,
              ),
            };
          }

          return {
            items: [
              ...state.items,
              { ...item, quantity: Math.min(quantity, item.stock) },
            ],
          };
        }),

      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((line) => line.variantId !== variantId),
        })),

      setQuantity: (variantId, quantity) =>
        set((state) => ({
          items: state.items
            .map((line) =>
              line.variantId === variantId
                ? {
                    ...line,
                    quantity: Math.max(1, Math.min(quantity, line.stock)),
                  }
                : line,
            )
            .filter((line) => line.quantity > 0),
        })),

      clear: () => set({ items: [] }),
    }),
    {
      name: "zakids-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    },
  ),
);

export function cartItemCount(items: CartItem[]): number {
  return items.reduce((sum, line) => sum + line.quantity, 0);
}

export function cartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, line) => sum + line.price * line.quantity, 0);
}
