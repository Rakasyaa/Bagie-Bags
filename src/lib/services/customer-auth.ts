import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import type { CustomerProfile, OrderRecord, SavedAddress } from "@/types";
import { mapDbOrders } from "@/lib/services/admin-data";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export function isCustomerLiveAuthEnabled(): boolean {
  return isSupabaseConfigured() && isSupabaseAdminConfigured();
}

interface DbAddressRow {
  id: string;
  label: string;
  recipient_name: string;
  whatsapp: string;
  address: string;
  district: string;
  city: string;
  province: string;
  postal_code: string;
  is_default: boolean;
}

interface DbProfileRow {
  id: string;
  role: "customer" | "admin";
  full_name: string;
  username: string;
  email: string;
  whatsapp: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  addresses?: DbAddressRow[] | null;
}

export function mapDbAddress(row: DbAddressRow): SavedAddress {
  return {
    id: row.id,
    label: row.label,
    recipientName: row.recipient_name,
    whatsapp: row.whatsapp,
    address: row.address,
    district: row.district,
    city: row.city,
    province: row.province,
    postalCode: row.postal_code,
    isDefault: row.is_default,
  };
}

export function mapDbProfile(row: DbProfileRow): CustomerProfile {
  const addresses = (row.addresses ?? [])
    .map(mapDbAddress)
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

  return {
    id: row.id,
    role: row.role,
    fullName: row.full_name,
    username: row.username,
    email: row.email,
    whatsapp: row.whatsapp ?? "",
    avatarUrl: row.avatar_url,
    isActive: row.is_active,
    addresses,
    createdAt: row.created_at,
  };
}

const PROFILE_SELECT =
  "id, role, full_name, username, email, whatsapp, avatar_url, is_active, created_at, addresses(id, label, recipient_name, whatsapp, address, district, city, province, postal_code, is_default)";

function buildFallbackUsername(email: string, rawHint?: unknown): string {
  const hint = typeof rawHint === "string" ? rawHint : email.split("@")[0] || "customer";
  const cleaned = hint
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, "")
    .slice(0, 18);
  const base = cleaned.length >= 3 ? cleaned : `user${cleaned}`;
  return base;
}

export async function getCustomerProfileById(userId: string): Promise<CustomerProfile | null> {
  if (!isCustomerLiveAuthEnabled() || !isValidUuid(userId)) return null;

  const sb = createSupabaseAdminClient();
  const { data, error } = await sb
    .from("profiles")
    .select(PROFILE_SELECT)
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return mapDbProfile(data as unknown as DbProfileRow);
}

/**
 * Pastikan setiap akun yang ada di `auth.users` selalu memiliki baris di tabel `profiles`.
 */
export async function ensureProfileForAuthUser(authUser: User): Promise<CustomerProfile | null> {
  if (!isCustomerLiveAuthEnabled()) return null;

  const existing = await getCustomerProfileById(authUser.id);
  if (existing) return existing;

  const email = (authUser.email ?? "").trim().toLowerCase();
  if (!email) return null;

  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const rawFullName =
    typeof meta.full_name === "string" && meta.full_name.trim().length >= 2
      ? meta.full_name.trim()
      : email.split("@")[0] || "Bagiee Friend";

  const baseUsername = buildFallbackUsername(email, meta.username);
  const sb = createSupabaseAdminClient();

  let candidateUsername = baseUsername;
  const { data: taken } = await sb
    .from("profiles")
    .select("id")
    .eq("username", candidateUsername)
    .maybeSingle();

  if (taken) {
    const suffix = authUser.id.replace(/-/g, "").slice(0, 5);
    candidateUsername = `${baseUsername.slice(0, 18)}_${suffix}`;
  }

  const { data, error } = await sb
    .from("profiles")
    .insert({
      id: authUser.id,
      role: "customer",
      full_name: rawFullName,
      username: candidateUsername,
      email,
      whatsapp: typeof meta.whatsapp === "string" ? meta.whatsapp.trim() : "",
      avatar_url: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
      is_active: true,
    })
    .select(PROFILE_SELECT)
    .single();

  if (error || !data) {
    return getCustomerProfileById(authUser.id);
  }

  return mapDbProfile(data as unknown as DbProfileRow);
}

/**
 * Mengambil profil customer yang sedang login berdasarkan sesi Supabase Auth (server-verified).
 * Di-memoize per-render dengan `React.cache` dan skip cepat bila tidak ada cookie sesi `sb-*`.
 */
export const getCurrentCustomer = cache(async (): Promise<CustomerProfile | null> => {
  if (!isCustomerLiveAuthEnabled()) return null;

  try {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore.getAll().some((c) => c.name.startsWith("sb-"));
    if (!hasAuthCookie) return null;

    const sb = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await sb.auth.getUser();

    if (error || !user) return null;

    const profile = await ensureProfileForAuthUser(user);
    if (!profile || !profile.isActive) return null;
    return profile;
  } catch {
    return null;
  }
});

export async function getCustomerOrders(userId: string): Promise<OrderRecord[]> {
  if (!isCustomerLiveAuthEnabled() || !isValidUuid(userId)) return [];

  const sb = createSupabaseAdminClient();
  const { data, error } = await sb
    .from("orders")
    .select(
      "id, order_code, user_id, is_guest, recipient_name, email, whatsapp, shipping_address, notes, subtotal, addon_total, total, status, created_at, updated_at, order_items(product_id, product_name, base_price, addon_price, quantity, line_total, customization_snapshot, photo_storage_path), payments(method, status, proof_storage_path)",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return mapDbOrders(data as unknown as Parameters<typeof mapDbOrders>[0]);
}

export async function getCustomerOrderCount(userId: string): Promise<number> {
  if (!isCustomerLiveAuthEnabled() || !isValidUuid(userId)) return 0;

  const sb = createSupabaseAdminClient();
  const { count, error } = await sb
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error || typeof count !== "number") return 0;
  return count;
}
