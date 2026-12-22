import "server-only";
import type {
  CustomerProfile,
  OrderItemSnapshot,
  OrderRecord,
  OrderShippingAddress,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PromoCode,
  SavedAddress,
  SelectedColor,
} from "@/types";
import { mockCustomers, mockOrders, mockPromoCodes } from "@/lib/data/mock/operations";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured, SUPABASE_BUCKETS } from "@/lib/supabase/config";

interface DbOrderItemRow {
  product_id: string | null;
  product_name: string;
  base_price: number;
  addon_price: number;
  quantity: number;
  line_total: number;
  customization_snapshot: {
    slug?: string;
    image?: string | null;
    colors?: SelectedColor[];
    photoFrame?: boolean;
    photoFileName?: string | null;
  } | null;
  photo_storage_path: string | null;
}

interface DbPaymentRow {
  method: string;
  status: PaymentStatus;
  proof_storage_path: string | null;
}

interface DbOrderRow {
  id: string;
  order_code: string;
  user_id: string | null;
  is_guest: boolean;
  recipient_name: string;
  email: string;
  whatsapp: string;
  shipping_address: Partial<OrderShippingAddress> | null;
  notes: string | null;
  subtotal: number;
  addon_total: number;
  total: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
  order_items?: DbOrderItemRow[] | null;
  payments?: DbPaymentRow[] | null;
}

function isDirectUrl(path: string): boolean {
  return path.startsWith("http") || path.startsWith("/") || path.startsWith("data:");
}

async function batchSignCustomerPaths(paths: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p) => p && !isDirectUrl(p)))];
  const map = new Map<string, string>();
  if (unique.length === 0) return map;

  try {
    const sb = createSupabaseAdminClient();
    const { data } = await sb.storage
      .from(SUPABASE_BUCKETS.customerUploads)
      .createSignedUrls(unique, 60 * 60);

    for (const item of data ?? []) {
      const signed = item.signedUrl ?? item.signedURL;
      if (item.path && signed) {
        map.set(item.path, signed);
      }
    }
  } catch {
    // Jika signing batch gagal, kembalikan map kosong agar daftar pesanan tetap tampil
  }

  return map;
}

function resolveSignedPath(path: string | null | undefined, signedMap: Map<string, string>): string | null {
  if (!path) return null;
  if (isDirectUrl(path)) return path;
  return signedMap.get(path) ?? null;
}

export async function mapDbOrders(
  rows: DbOrderRow[],
  options?: { includeSignedMedia?: boolean },
): Promise<OrderRecord[]> {
  if (rows.length === 0) return [];

  const includeSignedMedia = options?.includeSignedMedia ?? true;
  let signedMap = new Map<string, string>();

  if (includeSignedMedia) {
    const pathsToSign: string[] = [];
    for (const row of rows) {
      const paymentPath = row.payments?.[0]?.proof_storage_path;
      if (paymentPath) pathsToSign.push(paymentPath);
      for (const it of row.order_items ?? []) {
        if (it.photo_storage_path) pathsToSign.push(it.photo_storage_path);
      }
    }
    signedMap = await batchSignCustomerPaths(pathsToSign);
  }

  return rows.map((row) => {
    const payment = row.payments?.[0];
    const proofUrl = includeSignedMedia
      ? resolveSignedPath(payment?.proof_storage_path, signedMap)
      : null;

    const items: OrderItemSnapshot[] = (row.order_items ?? []).map((it) => {
      const snap = it.customization_snapshot ?? {};
      return {
        productId: it.product_id ?? "",
        slug: snap.slug ?? "",
        name: it.product_name,
        image: snap.image ?? null,
        quantity: it.quantity,
        basePrice: it.base_price,
        addonPrice: it.addon_price,
        lineTotal: it.line_total,
        colors: Array.isArray(snap.colors) ? snap.colors : [],
        photoFrame: Boolean(snap.photoFrame),
        photoFileName: snap.photoFileName ?? null,
        photoPreviewUrl: includeSignedMedia
          ? resolveSignedPath(it.photo_storage_path, signedMap)
          : null,
      };
    });

    const addr = row.shipping_address ?? {};
    return {
      id: row.id,
      code: row.order_code,
      userId: row.user_id,
      isGuest: row.is_guest,
      status: row.status,
      paymentStatus: payment?.status ?? "unpaid",
      paymentMethod: (payment?.method as PaymentMethod) || "bank_transfer",
      paymentProofUrl: proofUrl,
      paymentProofName: payment?.proof_storage_path?.split("/").pop() ?? null,
      items,
      subtotal: row.subtotal,
      addonTotal: row.addon_total,
      total: row.total,
      shipping: {
        recipientName: row.recipient_name,
        email: row.email,
        whatsapp: row.whatsapp,
        address: addr.address ?? "",
        district: addr.district ?? "",
        city: addr.city ?? "",
        province: addr.province ?? "",
        postalCode: addr.postalCode ?? "",
        notes: row.notes ?? "",
      },
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      persisted: true,
    };
  });
}

export async function mapDbOrder(row: DbOrderRow): Promise<OrderRecord> {
  const [mapped] = await mapDbOrders([row]);
  return mapped;
}

export async function getAdminOrders(options?: {
  includeSignedMedia?: boolean;
}): Promise<OrderRecord[]> {
  if (!isSupabaseAdminConfigured()) return mockOrders;

  const sb = createSupabaseAdminClient();
  const { data, error } = await sb
    .from("orders")
    .select(
      "id, order_code, user_id, is_guest, recipient_name, email, whatsapp, shipping_address, notes, subtotal, addon_total, total, status, created_at, updated_at, order_items(product_id, product_name, base_price, addon_price, quantity, line_total, customization_snapshot, photo_storage_path), payments(method, status, proof_storage_path)",
    )
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return mapDbOrders(data as unknown as DbOrderRow[], options);
}

export async function getAdminCustomers(): Promise<CustomerProfile[]> {
  if (!isSupabaseAdminConfigured()) return mockCustomers;

  const sb = createSupabaseAdminClient();
  const { data, error } = await sb
    .from("profiles")
    .select(
      "id, role, full_name, username, email, whatsapp, avatar_url, is_active, created_at, addresses(id, label, recipient_name, whatsapp, address, district, city, province, postal_code, is_default)",
    )
    .eq("role", "customer")
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    role: row.role,
    fullName: row.full_name,
    username: row.username,
    email: row.email,
    whatsapp: row.whatsapp ?? "",
    avatarUrl: row.avatar_url,
    isActive: row.is_active,
    createdAt: row.created_at,
    addresses: ((row.addresses ?? []) as Array<{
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
    }>).map<SavedAddress>((a) => ({
      id: a.id,
      label: a.label,
      recipientName: a.recipient_name,
      whatsapp: a.whatsapp,
      address: a.address,
      district: a.district,
      city: a.city,
      province: a.province,
      postalCode: a.postal_code,
      isDefault: a.is_default,
    })),
  }));
}

export async function getAdminPromoCodes(): Promise<PromoCode[]> {
  if (!isSupabaseAdminConfigured()) return mockPromoCodes;

  const sb = createSupabaseAdminClient();
  const { data, error } = await sb
    .from("promotions")
    .select("id, payload, is_active")
    .eq("placement", "promo-code")
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map((row) => {
    const p = (row.payload ?? {}) as Partial<PromoCode>;
    return {
      id: row.id,
      code: p.code ?? "",
      title: p.title ?? "",
      description: p.description ?? "",
      discountType: p.discountType ?? "percentage",
      discountValue: p.discountValue ?? 0,
      minPurchase: p.minPurchase ?? 0,
      isActive: row.is_active,
      validUntil: p.validUntil ?? "",
    };
  });
}
