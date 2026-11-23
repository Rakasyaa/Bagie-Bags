"use client";

import { useMemo, useSyncExternalStore } from "react";
import { summarizeCart } from "@/lib/pricing";
import { getServerSnapshot, getSnapshot, subscribe } from "./cart-store";

export function useCart() {
  const { items, hydrated } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const summary = useMemo(() => summarizeCart(items), [items]);
  return { items, hydrated, summary };
}

export function useCartCount(): number {
  const { items } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

