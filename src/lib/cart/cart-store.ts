/**
 * Cart store untuk guest (client-side).
 *
 * Keranjang disimpan di localStorage agar tidak hilang saat pindah halaman atau
 * refresh. Ini HANYA untuk keranjang — pesanan tidak pernah disimpan di sini.
 * Pada Phase 5, keranjang user yang login disinkronkan ke tabel carts/cart_items
 * dan keranjang guest di-merge saat login.
 */
import type { CartItem } from "@/types";

const STORAGE_KEY = "bagiee:cart:v1";

export interface CartSnapshot {
  items: CartItem[];
  hydrated: boolean;
}

export type CartMutationResult = { ok: true } | { ok: false; error: string };

const SERVER_SNAPSHOT: CartSnapshot = { items: [], hydrated: false };
let snapshot: CartSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();
let storageListenerAttached = false;

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<CartItem>;
  return (
    typeof v.id === "string" &&
    typeof v.productId === "string" &&
    typeof v.name === "string" &&
    typeof v.unitPrice === "number" &&
    typeof v.quantity === "number" &&
    typeof v.customization === "object"
  );
}

function readStorage(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    const items = (parsed as { items?: unknown })?.items;
    return Array.isArray(items) ? items.filter(isCartItem) : [];
  } catch {
    return [];
  }
}

function ensureHydrated() {
  if (!snapshot.hydrated && typeof window !== "undefined") {
    snapshot = { items: readStorage(), hydrated: true };
  }
}

function emit() {
  for (const listener of listeners) listener();
}

function commit(items: CartItem[]): CartMutationResult {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, items }));
  } catch {
    return {
      ok: false,
      error:
        "Penyimpanan browser penuh. Hapus beberapa item atau gunakan foto dengan ukuran lebih kecil.",
    };
  }
  snapshot = { items, hydrated: true };
  emit();
  return { ok: true };
}

function onStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY) return;
  snapshot = { items: readStorage(), hydrated: true };
  emit();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!storageListenerAttached) {
    window.addEventListener("storage", onStorage);
    storageListenerAttached = true;
  }
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): CartSnapshot {
  ensureHydrated();
  return snapshot;
}

export function getServerSnapshot(): CartSnapshot {
  return SERVER_SNAPSHOT;
}

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Item dengan konfigurasi identik (tanpa foto) digabung menjadi satu baris. */
function configSignature(item: Pick<CartItem, "productId" | "customization">): string {
  const colors = item.customization.colors.map((c) => `${c.slot}:${c.optionId}`).join("|");
  return `${item.productId}#${colors}#${item.customization.photoFrame.selected ? 1 : 0}`;
}

export type NewCartItem = Omit<CartItem, "id" | "addedAt">;

export const cartActions = {
  add(item: NewCartItem): CartMutationResult {
    ensureHydrated();
    const items = snapshot.items;
    const mergeable = !item.customization.photoFrame.photo;
    const signature = configSignature(item);
    const existing = mergeable
      ? items.find((i) => !i.customization.photoFrame.photo && configSignature(i) === signature)
      : undefined;

    if (existing) {
      const quantity = Math.min(existing.quantity + item.quantity, existing.maxQuantity);
      return commit(items.map((i) => (i.id === existing.id ? { ...i, quantity } : i)));
    }

    return commit([...items, { ...item, id: createId(), addedAt: new Date().toISOString() }]);
  },

  updateQuantity(id: string, quantity: number): CartMutationResult {
    ensureHydrated();
    return commit(
      snapshot.items.map((i) =>
        i.id === id ? { ...i, quantity: Math.max(1, Math.min(quantity, i.maxQuantity)) } : i,
      ),
    );
  },

  remove(id: string): CartMutationResult {
    ensureHydrated();
    return commit(snapshot.items.filter((i) => i.id !== id));
  },

  clear(): CartMutationResult {
    ensureHydrated();
    return commit([]);
  },
};

