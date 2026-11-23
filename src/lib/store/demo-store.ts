/**
 * Client-side demo store untuk sinkronisasi UI sebelum integrasi Supabase (Phase 5).
 *
 * Menyimpan:
 *  - Sesi login customer simulasi (TIDAK menyimpan password plaintext)
 *  - Pesanan simulasi yang baru dibuat dari Checkout / diperbarui oleh Admin
 *  - Perubahan produk, warna, pelanggan, dan promosi di Admin Dashboard (mode preview)
 *
 * Semua status jujur menandai `persisted: false` dan siap diganti Supabase
 * pada Phase 5 tanpa merombak komponen UI.
 */
import type {
  ColorOption,
  CustomerProfile,
  CustomizationOptionSet,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  Product,
  PromoCode,
  Promotion,
  SavedAddress,
  StoreSettings,
} from "@/types";
import { mockColorOptions, mockOptionSets } from "@/lib/data/mock/customization";
import { mockProducts } from "@/lib/data/mock/products";
import { mockPromotions, mockStoreSettings } from "@/lib/data/mock/content";
import { mockCustomers, mockOrders, mockPromoCodes } from "@/lib/data/mock/operations";

const STORAGE_KEY = "bagiee:demo-state:v1";

export interface DemoAppState {
  currentUserId: string | null;
  customers: CustomerProfile[];
  orders: OrderRecord[];
  products: Product[];
  optionSets: CustomizationOptionSet[];
  colorOptions: ColorOption[];
  promotions: Promotion[];
  promoCodes: PromoCode[];
  settings: StoreSettings;
  hydrated: boolean;
}

function createInitialState(hydrated: boolean): DemoAppState {
  return {
    currentUserId: null,
    customers: mockCustomers,
    orders: mockOrders,
    products: mockProducts,
    optionSets: mockOptionSets,
    colorOptions: mockColorOptions,
    promotions: mockPromotions,
    promoCodes: mockPromoCodes,
    settings: mockStoreSettings,
    hydrated,
  };
}

const SERVER_SNAPSHOT: DemoAppState = createInitialState(false);
let snapshot: DemoAppState = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();
let storageBound = false;

function readState(): DemoAppState {
  const base = createInitialState(true);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<DemoAppState>;
    return {
      ...base,
      currentUserId: typeof parsed.currentUserId === "string" ? parsed.currentUserId : null,
      customers: Array.isArray(parsed.customers) ? parsed.customers : base.customers,
      orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
      products: Array.isArray(parsed.products) ? parsed.products : base.products,
      optionSets: Array.isArray(parsed.optionSets) ? parsed.optionSets : base.optionSets,
      colorOptions: Array.isArray(parsed.colorOptions) ? parsed.colorOptions : base.colorOptions,
      promotions: Array.isArray(parsed.promotions) ? parsed.promotions : base.promotions,
      promoCodes: Array.isArray(parsed.promoCodes) ? parsed.promoCodes : base.promoCodes,
      settings: parsed.settings ? { ...base.settings, ...parsed.settings } : base.settings,
      hydrated: true,
    };
  } catch {
    return base;
  }
}

function ensureHydrated() {
  if (!snapshot.hydrated && typeof window !== "undefined") {
    snapshot = readState();
  }
}

function emit() {
  for (const listener of listeners) listener();
}

function commit(next: DemoAppState) {
  snapshot = { ...next, hydrated: true };
  try {
    const { hydrated: _h, ...serializable } = snapshot;
    void _h;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Abaikan quota error pada preview lokal
  }
  emit();
}

function onStorage(e: StorageEvent) {
  if (e.key !== STORAGE_KEY) return;
  snapshot = readState();
  emit();
}

export function subscribeDemoState(listener: () => void): () => void {
  listeners.add(listener);
  if (!storageBound && typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
    storageBound = true;
  }
  return () => {
    listeners.delete(listener);
  };
}

export function getDemoSnapshot(): DemoAppState {
  ensureHydrated();
  return snapshot;
}

export function getDemoServerSnapshot(): DemoAppState {
  return SERVER_SNAPSHOT;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const demoActions = {
  // ---------- Auth (UI simulation; password NEVER stored) ----------
  login(identifier: string): { ok: true; user: CustomerProfile } | { ok: false; error: string } {
    ensureHydrated();
    const key = identifier.trim().toLowerCase();
    const found = snapshot.customers.find(
      (c) => c.email.toLowerCase() === key || c.username.toLowerCase() === key,
    );
    if (!found) {
      return {
        ok: false,
        error: "Akun tidak ditemukan. Coba gunakan nadia@bagiee.demo atau daftar akun baru.",
      };
    }
    if (!found.isActive) {
      return { ok: false, error: "Akun ini sedang dinonaktifkan oleh admin." };
    }
    commit({ ...snapshot, currentUserId: found.id });
    return { ok: true, user: found };
  },

  register(input: {
    fullName: string;
    username: string;
    email: string;
  }): { ok: true; user: CustomerProfile } | { ok: false; error: string } {
    ensureHydrated();
    const email = input.email.trim().toLowerCase();
    const username = input.username.trim().toLowerCase();
    if (snapshot.customers.some((c) => c.email.toLowerCase() === email)) {
      return { ok: false, error: "Email sudah terdaftar." };
    }
    if (snapshot.customers.some((c) => c.username.toLowerCase() === username)) {
      return { ok: false, error: "Username sudah digunakan." };
    }
    const user: CustomerProfile = {
      id: makeId("usr"),
      role: "customer",
      fullName: input.fullName.trim(),
      username,
      email,
      whatsapp: "",
      avatarUrl: null,
      isActive: true,
      addresses: [],
      createdAt: new Date().toISOString(),
    };
    commit({
      ...snapshot,
      customers: [user, ...snapshot.customers],
      currentUserId: user.id,
    });
    return { ok: true, user };
  },

  logout() {
    ensureHydrated();
    commit({ ...snapshot, currentUserId: null });
  },

  // ---------- Profile & Addresses ----------
  updateProfile(
    userId: string,
    patch: Partial<Pick<CustomerProfile, "fullName" | "username" | "email" | "whatsapp" | "isActive">>,
  ): { ok: true } | { ok: false; error: string } {
    ensureHydrated();
    if (patch.email) {
      const email = patch.email.trim().toLowerCase();
      if (snapshot.customers.some((c) => c.id !== userId && c.email.toLowerCase() === email)) {
        return { ok: false, error: "Email sudah dipakai akun lain." };
      }
    }
    if (patch.username) {
      const username = patch.username.trim().toLowerCase();
      if (snapshot.customers.some((c) => c.id !== userId && c.username.toLowerCase() === username)) {
        return { ok: false, error: "Username sudah dipakai akun lain." };
      }
    }
    commit({
      ...snapshot,
      customers: snapshot.customers.map((c) =>
        c.id === userId ? { ...c, ...patch } : c,
      ),
    });
    return { ok: true };
  },

  addCustomerByAdmin(input: {
    fullName: string;
    username: string;
    email: string;
    whatsapp: string;
  }): { ok: true } | { ok: false; error: string } {
    ensureHydrated();
    const email = input.email.trim().toLowerCase();
    const username = input.username.trim().toLowerCase();
    if (snapshot.customers.some((c) => c.email.toLowerCase() === email)) {
      return { ok: false, error: "Email sudah terdaftar." };
    }
    if (snapshot.customers.some((c) => c.username.toLowerCase() === username)) {
      return { ok: false, error: "Username sudah digunakan." };
    }
    const user: CustomerProfile = {
      id: makeId("usr"),
      role: "customer",
      fullName: input.fullName.trim(),
      username,
      email,
      whatsapp: input.whatsapp.trim(),
      avatarUrl: null,
      isActive: true,
      addresses: [],
      createdAt: new Date().toISOString(),
    };
    commit({ ...snapshot, customers: [user, ...snapshot.customers] });
    return { ok: true };
  },

  deleteCustomer(userId: string) {
    ensureHydrated();
    commit({
      ...snapshot,
      currentUserId: snapshot.currentUserId === userId ? null : snapshot.currentUserId,
      customers: snapshot.customers.filter((c) => c.id !== userId),
    });
  },

  saveAddress(userId: string, address: Omit<SavedAddress, "id"> & { id?: string }) {
    ensureHydrated();
    commit({
      ...snapshot,
      customers: snapshot.customers.map((c) => {
        if (c.id !== userId) return c;
        const id = address.id ?? makeId("addr");
        const exists = c.addresses.some((a) => a.id === id);
        const makeDefault = address.isDefault || c.addresses.length === 0;
        const nextList = exists
          ? c.addresses.map((a) =>
              a.id === id ? { ...address, id, isDefault: makeDefault } : makeDefault ? { ...a, isDefault: false } : a,
            )
          : [
              ...c.addresses.map((a) => (makeDefault ? { ...a, isDefault: false } : a)),
              { ...address, id, isDefault: makeDefault },
            ];
        return { ...c, addresses: nextList };
      }),
    });
  },

  deleteAddress(userId: string, addressId: string) {
    ensureHydrated();
    commit({
      ...snapshot,
      customers: snapshot.customers.map((c) => {
        if (c.id !== userId) return c;
        const remaining = c.addresses.filter((a) => a.id !== addressId);
        if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
          remaining[0] = { ...remaining[0], isDefault: true };
        }
        return { ...c, addresses: remaining };
      }),
    });
  },

  // ---------- Orders ----------
  recordOrder(order: OrderRecord) {
    ensureHydrated();
    commit({ ...snapshot, orders: [order, ...snapshot.orders] });
  },

  updateOrderStatus(orderId: string, status: OrderStatus, paymentStatus?: PaymentStatus) {
    ensureHydrated();
    commit({
      ...snapshot,
      orders: snapshot.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              paymentStatus: paymentStatus ?? o.paymentStatus,
              updatedAt: new Date().toISOString(),
            }
          : o,
      ),
    });
  },

  attachPaymentProof(orderId: string, fileName: string, previewUrl: string) {
    ensureHydrated();
    commit({
      ...snapshot,
      orders: snapshot.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              paymentProofName: fileName,
              paymentProofUrl: previewUrl,
              paymentStatus: "pending_verification",
              updatedAt: new Date().toISOString(),
            }
          : o,
      ),
    });
  },

  // ---------- Admin Products ----------
  upsertProduct(product: Product) {
    ensureHydrated();
    const exists = snapshot.products.some((p) => p.id === product.id);
    const products = exists
      ? snapshot.products.map((p) => (p.id === product.id ? product : p))
      : [product, ...snapshot.products];
    commit({ ...snapshot, products });
  },

  deleteProduct(productId: string) {
    ensureHydrated();
    commit({
      ...snapshot,
      products: snapshot.products.filter((p) => p.id !== productId),
    });
  },

  // ---------- Admin Customization ----------
  upsertColorOption(option: ColorOption) {
    ensureHydrated();
    const exists = snapshot.colorOptions.some((o) => o.id === option.id);
    const colorOptions = exists
      ? snapshot.colorOptions.map((o) => (o.id === option.id ? option : o))
      : [...snapshot.colorOptions, option];
    commit({ ...snapshot, colorOptions });
  },

  deleteColorOption(optionId: string) {
    ensureHydrated();
    commit({
      ...snapshot,
      colorOptions: snapshot.colorOptions.filter((o) => o.id !== optionId),
    });
  },

  updatePhotoFrameAddonPrice(price: number) {
    ensureHydrated();
    commit({
      ...snapshot,
      settings: { ...snapshot.settings, photoFrameAddonPrice: Math.max(0, Math.round(price)) },
    });
  },

  // ---------- Admin Promotions ----------
  updatePromotion(promotion: Promotion) {
    ensureHydrated();
    commit({
      ...snapshot,
      promotions: snapshot.promotions.map((p) => (p.id === promotion.id ? promotion : p)),
    });
  },

  upsertPromoCode(code: PromoCode) {
    ensureHydrated();
    const exists = snapshot.promoCodes.some((c) => c.id === code.id);
    const promoCodes = exists
      ? snapshot.promoCodes.map((c) => (c.id === code.id ? code : c))
      : [code, ...snapshot.promoCodes];
    commit({ ...snapshot, promoCodes });
  },

  deletePromoCode(id: string) {
    ensureHydrated();
    commit({
      ...snapshot,
      promoCodes: snapshot.promoCodes.filter((c) => c.id !== id),
    });
  },

  resetAll() {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    commit(createInitialState(true));
  },
};

