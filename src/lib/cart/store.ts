import { create } from "zustand";
import { persist } from "zustand/middleware";

import { addQty, nextQty } from "@/lib/cart/qty";

export type CartLine = {
  sku: string;
  qty: string;
  addedAt: number;
};

type CartState = {
  lines: CartLine[];
  isOpen: boolean;
  hydrated: boolean;
  add: (sku: string, qty: string) => void;
  setQty: (sku: string, qty: string) => void;
  remove: (sku: string) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
  toggle: () => void;
  setHydrated: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      isOpen: false,
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),
      add: (sku, qty) =>
        set((state) => {
          const key = sku.trim();
          if (!key) return state;
          const existing = state.lines.find((line) => line.sku === key);
          const next = addQty(existing?.qty ?? null, qty);
          if (!next) return state;
          if (!existing) {
            return { lines: [...state.lines, { sku: key, qty: next, addedAt: Date.now() }] };
          }
          return {
            lines: state.lines.map((line) => (line.sku === key ? { ...line, qty: next } : line)),
          };
        }),
      setQty: (sku, qty) =>
        set((state) => {
          const next = nextQty(qty);
          if (!next) return { lines: state.lines.filter((line) => line.sku !== sku) };
          return {
            lines: state.lines.map((line) => (line.sku === sku ? { ...line, qty: next } : line)),
          };
        }),
      remove: (sku) => set((state) => ({ lines: state.lines.filter((line) => line.sku !== sku) })),
      clear: () => set({ lines: [] }),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggle: () => set((state) => ({ isOpen: !state.isOpen })),
    }),
    {
      name: "cart.v1",
      skipHydration: true,
      partialize: (state) => ({ lines: state.lines }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
