"use server";

import { revalidatePath, updateTag } from "next/cache";
import type {
  ColorOption,
  ColorSlotConfig,
  OrderStatus,
  PaymentStatus,
  PhotoFrameMode,
  Product,
  ProductStatus,
  PromoCode,
  Promotion,
} from "@/types";
import { getAdminSession } from "@/lib/auth/admin-session";
import { CATALOG_CACHE_TAGS } from "@/lib/services/catalog";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured, SUPABASE_BUCKETS } from "@/lib/supabase/config";

type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

async function requireAdmin(): Promise<ActionResult | null> {
  const session = await getAdminSession();
  if (!session) return { ok: false, error: "Unauthorized: sesi admin tidak valid." };
  if (!isSupabaseAdminConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi di server." };
  }
  return null;
}

function revalidateStorefront(slug?: string, tags: string[] = [CATALOG_CACHE_TAGS.all]) {
  for (const tag of tags) {
    updateTag(tag);
  }
  if (slug) {
    updateTag(CATALOG_CACHE_TAGS.product(slug));
  }
  revalidatePath("/");
  revalidatePath("/products");
  if (slug) revalidatePath(`/products/${slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/admin/customization");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/users");
  revalidatePath("/admin/promotions");
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function uploadAdminImageAction(
  formData: FormData,
): Promise<ActionResult<{ url: string }>> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const file = formData.get("file");
  const target = String(formData.get("bucket") ?? "product");
  if (!(file instanceof File)) return { ok: false, error: "File tidak ditemukan." };
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: "Format gambar harus JPG, PNG, atau WEBP." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "Ukuran gambar maksimal 5 MB." };
  }

  const bucket =
    target === "color" ? SUPABASE_BUCKETS.colorReferences : SUPABASE_BUCKETS.productImages;
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  const sb = createSupabaseAdminClient();
  const arrayBuffer = await file.arrayBuffer();
  const { error } = await sb.storage.from(bucket).upload(path, arrayBuffer, {
    contentType: file.type,
    upsert: false,
  });

  if (error) return { ok: false, error: `Gagal mengunggah gambar: ${error.message}` };

  const { data } = sb.storage.from(bucket).getPublicUrl(path);
  return { ok: true, data: { url: data.publicUrl } };
}

export async function saveProductAction(
  product: Product,
  isNew: boolean,
): Promise<ActionResult<{ id: string }>> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const name = product.name.trim();
  const slug = product.slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  if (name.length < 2) return { ok: false, error: "Nama produk minimal 2 karakter." };
  if (!slug) return { ok: false, error: "Slug produk wajib diisi." };

  const sb = createSupabaseAdminClient();
  const payload = {
    category_id: product.categoryId || null,
    slug,
    name,
    tagline: product.tagline.trim(),
    description: product.description.trim(),
    details: product.details,
    price: Math.max(0, Math.round(product.price)),
    compare_at_price:
      product.compareAtPrice != null && product.compareAtPrice > 0
        ? Math.round(product.compareAtPrice)
        : null,
    stock: Math.max(0, Math.round(product.stock)),
    allow_preorder: Boolean(product.allowPreorder),
    status: product.status,
    collections: product.collections,
    collaboration: product.collaboration || null,
    is_featured: Boolean(product.isFeatured),
    photo_frame_mode: product.customization.photoFrame,
    updated_at: new Date().toISOString(),
  };

  let productId = product.id;

  if (isNew) {
    const { data, error } = await sb
      .from("products")
      .insert(payload)
      .select("id")
      .single();
    if (error || !data) {
      return { ok: false, error: error?.message ?? "Gagal menambahkan produk." };
    }
    productId = data.id;
  } else {
    const { error } = await sb.from("products").update(payload).eq("id", productId);
    if (error) return { ok: false, error: error.message };
  }

  // Sync product_images
  await sb.from("product_images").delete().eq("product_id", productId);
  if (product.images.length > 0) {
    const { error: imgErr } = await sb.from("product_images").insert(
      product.images.map((img, i) => ({
        product_id: productId,
        url: img.url,
        alt: img.alt || name,
        sort_order: i + 1,
      })),
    );
    if (imgErr) return { ok: false, error: `Produk tersimpan, tapi gagal simpan gambar: ${imgErr.message}` };
  }

  // Sync product_customization_options
  await sb.from("product_customization_options").delete().eq("product_id", productId);
  if (product.customization.colorSlots.length > 0) {
    const { error: slotErr } = await sb.from("product_customization_options").insert(
      product.customization.colorSlots.map((slot) => ({
        product_id: productId,
        slot_key: slot.key,
        slot_label: slot.label,
        slot_hint: slot.hint ?? null,
        option_set_slug: slot.optionSetId,
        is_required: slot.required,
      })),
    );
    if (slotErr) return { ok: false, error: `Gagal simpan konfigurasi warna: ${slotErr.message}` };
  }

  revalidateStorefront(slug);
  return { ok: true, data: { id: productId } };
}

export async function toggleProductStatusAction(
  productId: string,
  status: ProductStatus,
  slug?: string,
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const { error } = await sb
    .from("products")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", productId);

  if (error) return { ok: false, error: error.message };
  revalidateStorefront(slug);
  return { ok: true };
}

export async function deleteProductAction(productId: string, slug?: string): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const { error } = await sb.from("products").delete().eq("id", productId);
  if (error) return { ok: false, error: error.message };
  revalidateStorefront(slug);
  return { ok: true };
}

export async function saveColorOptionAction(
  option: ColorOption,
  setName: string,
  isNew: boolean,
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const row = {
    set_slug: option.setId,
    set_name: setName,
    name: option.name.trim(),
    hex: option.hex,
    image_url: option.imageUrl,
    is_active: option.isActive,
    sort_order: option.sortOrder,
  };

  const { error } = isNew
    ? await sb.from("customization_options").insert(row)
    : await sb.from("customization_options").update(row).eq("id", option.id);

  if (error) return { ok: false, error: error.message };
  revalidateStorefront();
  return { ok: true };
}

export async function deleteColorOptionAction(optionId: string): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const { error } = await sb.from("customization_options").delete().eq("id", optionId);
  if (error) return { ok: false, error: error.message };
  revalidateStorefront();
  return { ok: true };
}

export async function updateProductCustomizationAction(
  productId: string,
  slug: string,
  colorSlots: ColorSlotConfig[],
  photoFrameMode: PhotoFrameMode,
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const { error: prodErr } = await sb
    .from("products")
    .update({ photo_frame_mode: photoFrameMode, updated_at: new Date().toISOString() })
    .eq("id", productId);
  if (prodErr) return { ok: false, error: prodErr.message };

  await sb.from("product_customization_options").delete().eq("product_id", productId);
  if (colorSlots.length > 0) {
    const { error: slotErr } = await sb.from("product_customization_options").insert(
      colorSlots.map((slot) => ({
        product_id: productId,
        slot_key: slot.key,
        slot_label: slot.label,
        slot_hint: slot.hint ?? null,
        option_set_slug: slot.optionSetId,
        is_required: slot.required,
      })),
    );
    if (slotErr) return { ok: false, error: slotErr.message };
  }

  revalidateStorefront(slug);
  return { ok: true };
}

export async function savePhotoFramePriceAction(price: number): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const clean = Math.max(0, Math.round(price));
  const sb = createSupabaseAdminClient();
  const { data: existing } = await sb
    .from("promotions")
    .select("id")
    .eq("placement", "store-settings")
    .maybeSingle();

  const { error } = existing
    ? await sb
        .from("promotions")
        .update({ payload: { photoFrameAddonPrice: clean }, is_active: true })
        .eq("id", existing.id)
    : await sb.from("promotions").insert({
        placement: "store-settings",
        payload: { photoFrameAddonPrice: clean },
        is_active: true,
      });

  if (error) return { ok: false, error: error.message };
  revalidateStorefront();
  return { ok: true };
}

export async function updateOrderStatusAction(
  orderId: string,
  status: OrderStatus,
  paymentStatus?: PaymentStatus,
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const { error } = await sb
    .from("orders")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", orderId);
  if (error) return { ok: false, error: error.message };

  if (paymentStatus) {
    const { error: payErr } = await sb
      .from("payments")
      .update({
        status: paymentStatus,
        verified_at: paymentStatus === "paid" ? new Date().toISOString() : null,
      })
      .eq("order_id", orderId);
    if (payErr) return { ok: false, error: payErr.message };
  }

  revalidateStorefront();
  return { ok: true };
}

export async function savePromotionBannerAction(promotion: Promotion): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const { error } = await sb
    .from("promotions")
    .update({
      is_active: promotion.isActive,
      payload: {
        eyebrow: promotion.eyebrow,
        titleLines: promotion.titleLines,
        titleEmphasis: promotion.titleEmphasis,
        ctaLabel: promotion.ctaLabel,
        ctaHref: promotion.ctaHref,
        decoration: promotion.decoration,
      },
    })
    .eq("id", promotion.id);

  if (error) return { ok: false, error: error.message };
  revalidateStorefront();
  return { ok: true };
}

export async function savePromoCodeAction(
  promo: PromoCode,
  isNew: boolean,
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const row = {
    placement: "promo-code",
    is_active: promo.isActive,
    payload: {
      code: promo.code,
      title: promo.title,
      description: promo.description,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      minPurchase: promo.minPurchase,
      validUntil: promo.validUntil,
    },
  };

  const { error } = isNew
    ? await sb.from("promotions").insert(row)
    : await sb.from("promotions").update(row).eq("id", promo.id);

  if (error) return { ok: false, error: error.message };
  revalidateStorefront();
  return { ok: true };
}

export async function deletePromoCodeAction(id: string): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const { error } = await sb.from("promotions").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateStorefront();
  return { ok: true };
}

export async function updateCustomerByAdminAction(
  userId: string,
  patch: { fullName?: string; username?: string; email?: string; whatsapp?: string; isActive?: boolean },
): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const updateRow: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.fullName !== undefined) updateRow.full_name = patch.fullName.trim();
  if (patch.username !== undefined) updateRow.username = patch.username.trim().toLowerCase();
  if (patch.email !== undefined) updateRow.email = patch.email.trim().toLowerCase();
  if (patch.whatsapp !== undefined) updateRow.whatsapp = patch.whatsapp.trim();
  if (patch.isActive !== undefined) updateRow.is_active = patch.isActive;

  const { error } = await sb.from("profiles").update(updateRow).eq("id", userId);
  if (error) return { ok: false, error: error.message };
  revalidateStorefront();
  return { ok: true };
}

export async function deleteCustomerByAdminAction(userId: string): Promise<ActionResult> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const sb = createSupabaseAdminClient();
  const { error } = await sb.auth.admin.deleteUser(userId);
  if (error) return { ok: false, error: error.message };
  revalidateStorefront();
  return { ok: true };
}
