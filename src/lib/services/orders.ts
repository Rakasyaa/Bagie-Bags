/**
 * Order service (server-side).
 *
 * Semua harga & validasi dihitung ulang di server dari data katalog — client
 * hanya mengirim ID produk, ID warna, dan quantity.
 *
 * Jika Supabase sudah dikonfigurasi, pesanan disimpan permanen ke tabel
 * `orders`, `order_items`, `payments`, dan foto frame diunggah ke bucket
 * `customer-uploads` (private).
 */
import { after } from "next/server";
import type {
  OrderItemSnapshot,
  OrderRecord,
  PaymentMethod,
  PlaceOrderInput,
  PlaceOrderResult,
  SelectedColor,
  SlotKey,
} from "@/types";
import { canPurchase, getAvailability, getMaxQuantity } from "@/lib/catalog";
import { getAddonPrice } from "@/lib/pricing";
import { mapDbOrder } from "@/lib/services/admin-data";
import { getColorOptions, getProductsByIds, getStoreSettings } from "@/lib/services/catalog";
import { getCurrentCustomer, isValidUuid } from "@/lib/services/customer-auth";
import { notifyAdminNewOrder } from "@/lib/services/telegram";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured, SUPABASE_BUCKETS } from "@/lib/supabase/config";
import { validateConfiguration } from "@/lib/validation/customization";
import { normalizePhone, validateCheckout } from "@/lib/validation/checkout";

const MAX_LINES = 30;

function generateOrderCode(now: Date): string {
  const date = now.toISOString().slice(2, 10).replace(/-/g, "");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `BGE-${date}-${suffix}`;
}

async function uploadDataUrlToCustomerBucket(
  dataUrl: string,
  storagePath: string,
): Promise<string | null> {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const [, contentType, b64] = match;
  const buffer = Buffer.from(b64, "base64");
  const sb = createSupabaseAdminClient();
  const { error } = await sb.storage
    .from(SUPABASE_BUCKETS.customerUploads)
    .upload(storagePath, buffer, { contentType, upsert: true });
  if (error) return null;
  return storagePath;
}

function scheduleBackgroundTask(task: () => Promise<unknown>) {
  try {
    after(async () => {
      try {
        await task();
      } catch (err) {
        console.error("[orders] Background task gagal:", err);
      }
    });
  } catch {
    // Fallback bila dipanggil di luar request context Next.js
    void task().catch((err) => {
      console.error("[orders] Background task fallback gagal:", err);
    });
  }
}

export async function createOrderPreview(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const fieldErrors = validateCheckout(input.contact);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Periksa kembali data pemesan dan pembayaran.", fieldErrors };
  }

  if (!input.paymentProofDataUrl || !input.paymentProofFileName) {
    return { ok: false, message: "Unggah bukti pembayaran QRIS terlebih dahulu." };
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, message: "Keranjang kosong." };
  }
  if (input.items.length > MAX_LINES) {
    return { ok: false, message: "Jumlah item terlalu banyak untuk satu pesanan." };
  }

  const adminConfigured = isSupabaseAdminConfigured();
  const [settings, products, colorOptions, authenticatedCustomer] = await Promise.all([
    getStoreSettings(),
    getProductsByIds(input.items.map((i) => i.productId)),
    getColorOptions(),
    adminConfigured ? getCurrentCustomer() : Promise.resolve(null),
  ]);

  const itemErrors: string[] = [];
  const items: OrderItemSnapshot[] = [];
  const rawPhotoDataUrls: Array<string | null> = [];

  for (const line of input.items) {
    const product = products.find((p) => p.id === line.productId);
    if (!product) {
      itemErrors.push("Salah satu produk sudah tidak tersedia.");
      continue;
    }

    const availability = getAvailability(product);
    const maxQty = getMaxQuantity(product);
    if (!canPurchase(availability)) {
      itemErrors.push(`${product.name} sedang habis.`);
      continue;
    }
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > maxQty) {
      itemErrors.push(`Jumlah ${product.name} harus antara 1 dan ${maxQty}.`);
      continue;
    }

    const colorMap: Partial<Record<SlotKey, string>> = {};
    for (const c of line.colors ?? []) colorMap[c.slot] = c.optionId;

    const photoFrame =
      product.customization.photoFrame === "required" ? true : Boolean(line.photoFrame);
    const validation = validateConfiguration(
      product,
      { colors: colorMap, photoFrame, hasPhoto: Boolean(line.photoFileName) },
      colorOptions,
    );
    if (!validation.valid) {
      itemErrors.push(`Konfigurasi ${product.name} belum lengkap.`);
      continue;
    }

    const colors: SelectedColor[] = product.customization.colorSlots.flatMap((slot) => {
      const option = colorOptions.find((o) => o.id === colorMap[slot.key]);
      return option
        ? [{ slot: slot.key, label: slot.label, optionId: option.id, name: option.name, hex: option.hex }]
        : [];
    });

    const addonPrice = getAddonPrice(product, photoFrame, settings);
    items.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0]?.url ?? null,
      quantity: line.quantity,
      basePrice: product.price,
      addonPrice,
      lineTotal: (product.price + addonPrice) * line.quantity,
      colors,
      photoFrame,
      photoFileName: photoFrame ? (line.photoFileName ?? "").slice(0, 120) : null,
      photoPreviewUrl: null,
    });
    rawPhotoDataUrls.push(photoFrame ? (line.photoDataUrl ?? null) : null);
  }

  if (itemErrors.length > 0) {
    return { ok: false, message: "Beberapa item di keranjang perlu diperbarui.", itemErrors };
  }

  const subtotal = items.reduce((sum, i) => sum + i.basePrice * i.quantity, 0);
  const addonTotal = items.reduce((sum, i) => sum + i.addonPrice * i.quantity, 0);
  const total = subtotal + addonTotal;
  const now = new Date();
  const iso = now.toISOString();
  const code = generateOrderCode(now);

  const shipping = {
    recipientName: input.contact.recipientName.trim(),
    email: input.contact.email.trim(),
    whatsapp: normalizePhone(input.contact.whatsapp.trim()),
    address: input.contact.address.trim() || "Diambil langsung (Self-pickup)",
    district: input.contact.district.trim(),
    city: input.contact.city.trim(),
    province: input.contact.province,
    postalCode: input.contact.postalCode.trim(),
    notes: input.contact.notes.trim(),
  };

  const safeProofName = input.paymentProofFileName
    ? input.paymentProofFileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 60)
    : null;

  if (adminConfigured) {
    const sb = createSupabaseAdminClient();
    const resolvedUserId =
      authenticatedCustomer && isValidUuid(authenticatedCustomer.id)
        ? authenticatedCustomer.id
        : null;

    const { data: orderRow, error: orderErr } = await sb
      .from("orders")
      .insert({
        order_code: code,
        user_id: resolvedUserId,
        is_guest: !resolvedUserId,
        recipient_name: shipping.recipientName,
        email: shipping.email,
        whatsapp: shipping.whatsapp,
        shipping_address: {
          address: shipping.address,
          district: shipping.district,
          city: shipping.city,
          province: shipping.province,
          postalCode: shipping.postalCode,
        },
        notes: shipping.notes,
        subtotal,
        addon_total: addonTotal,
        total,
        status: "pending_payment",
      })
      .select("id")
      .single();

    if (orderErr || !orderRow) {
      return {
        ok: false,
        message: `Gagal menyimpan pesanan ke database: ${orderErr?.message ?? "unknown error"}`,
      };
    }

    // Unggah foto frame & bukti pembayaran secara paralel agar waktu proses jauh lebih cepat
    const [orderItemRows, proofPath] = await Promise.all([
      Promise.all(
        items.map(async (item, idx) => {
          let photoPath: string | null = null;
          const dataUrl = rawPhotoDataUrls[idx];
          if (item.photoFrame && dataUrl) {
            photoPath = await uploadDataUrlToCustomerBucket(
              dataUrl,
              `frames/${code}/${idx + 1}.jpg`,
            );
          }
          return {
            order_id: orderRow.id,
            product_id: item.productId,
            product_name: item.name,
            base_price: item.basePrice,
            addon_price: item.addonPrice,
            quantity: item.quantity,
            line_total: item.lineTotal,
            customization_snapshot: {
              slug: item.slug,
              image: item.image,
              colors: item.colors,
              photoFrame: item.photoFrame,
              photoFileName: item.photoFileName,
            },
            photo_storage_path: photoPath,
          };
        }),
      ),
      input.paymentProofDataUrl && safeProofName
        ? uploadDataUrlToCustomerBucket(
            input.paymentProofDataUrl,
            `proofs/${code}/${Date.now()}-${safeProofName}`,
          )
        : Promise.resolve(null),
    ]);

    if (input.paymentProofDataUrl && safeProofName && !proofPath) {
      await sb.from("orders").delete().eq("id", orderRow.id);
      return { ok: false, message: "Gagal mengunggah bukti pembayaran ke penyimpanan." };
    }

    const [{ error: itemsErr }, { error: payErr }] = await Promise.all([
      sb.from("order_items").insert(orderItemRows),
      sb.from("payments").insert({
        order_id: orderRow.id,
        method: input.contact.paymentMethod,
        status: proofPath ? "pending_verification" : "unpaid",
        proof_storage_path: proofPath,
        amount: total,
      }),
    ]);

    if (itemsErr) {
      return { ok: false, message: `Gagal menyimpan item pesanan: ${itemsErr.message}` };
    }
    if (payErr) {
      return { ok: false, message: `Gagal membuat catatan pembayaran: ${payErr.message}` };
    }

    const order: OrderRecord = {
      id: orderRow.id,
      code,
      userId: resolvedUserId,
      isGuest: !resolvedUserId,
      status: "pending_payment",
      paymentStatus: proofPath ? "pending_verification" : "unpaid",
      paymentMethod: input.contact.paymentMethod as PaymentMethod,
      paymentProofUrl: proofPath ? (input.paymentProofDataUrl ?? null) : null,
      paymentProofName: proofPath ? safeProofName : null,
      items,
      subtotal,
      addonTotal,
      total,
      shipping,
      createdAt: iso,
      updatedAt: iso,
      persisted: true,
    };

    // Jalankan notifikasi Telegram di background (`after`) agar pembeli langsung
    // mendapat konfirmasi & kode pesanan tanpa menunggu upload ke Telegram API.
    const telegramPayload = {
      order,
      paymentProofPath: proofPath,
      paymentProofDataUrl: input.paymentProofDataUrl ?? null,
      framePhotos: orderItemRows
        .map((row, idx) => ({
          itemIndex: idx + 1,
          productName: items[idx].name,
          quantity: items[idx].quantity,
          colorsText: items[idx].colors.map((c) => `${c.slot}: ${c.name}`).join(" · "),
          fileName: items[idx].photoFileName,
          storagePath: row.photo_storage_path,
          fallbackDataUrl: rawPhotoDataUrls[idx],
        }))
        .filter((f) => Boolean(f.storagePath || f.fallbackDataUrl)),
    };
    scheduleBackgroundTask(() => notifyAdminNewOrder(telegramPayload));

    return { ok: true, order };
  }

  // Fallback jika Supabase belum dikonfigurasi
  const order: OrderRecord = {
    id: `ord-${crypto.randomUUID().slice(0, 8)}`,
    code,
    userId: input.userId ?? null,
    isGuest: !input.userId,
    status: "pending_payment",
    paymentStatus: input.paymentProofDataUrl ? "pending_verification" : "unpaid",
    paymentMethod: input.contact.paymentMethod as PaymentMethod,
    paymentProofUrl: input.paymentProofDataUrl ?? null,
    paymentProofName: safeProofName,
    items,
    subtotal,
    addonTotal,
    total,
    shipping,
    createdAt: iso,
    updatedAt: iso,
    persisted: false,
  };

  const fallbackTelegramPayload = {
    order,
    paymentProofPath: null,
    paymentProofDataUrl: input.paymentProofDataUrl ?? null,
    framePhotos: items
      .map((item, idx) => ({
        itemIndex: idx + 1,
        productName: item.name,
        quantity: item.quantity,
        colorsText: item.colors.map((c) => `${c.slot}: ${c.name}`).join(" · "),
        fileName: item.photoFileName,
        storagePath: null,
        fallbackDataUrl: rawPhotoDataUrls[idx],
      }))
      .filter((f) => Boolean(f.fallbackDataUrl)),
  };
  scheduleBackgroundTask(() => notifyAdminNewOrder(fallbackTelegramPayload));

  return { ok: true, order };
}

export async function lookupGuestOrderInDb(
  codeInput: string,
  verifyInput: string,
): Promise<OrderRecord | null> {
  if (!isSupabaseAdminConfigured()) return null;

  const code = codeInput.trim().toUpperCase();
  const verify = verifyInput.trim().toLowerCase();
  if (!code || !verify) return null;

  const sb = createSupabaseAdminClient();
  const { data, error } = await sb
    .from("orders")
    .select(
      "id, order_code, user_id, is_guest, recipient_name, email, whatsapp, shipping_address, notes, subtotal, addon_total, total, status, created_at, updated_at, order_items(product_id, product_name, base_price, addon_price, quantity, line_total, customization_snapshot, photo_storage_path), payments(method, status, proof_storage_path)",
    )
    .eq("order_code", code)
    .maybeSingle();

  if (error || !data) return null;

  const emailMatch = data.email.toLowerCase() === verify;
  const digits = data.whatsapp.replace(/\D/g, "");
  const verifyDigits = verify.replace(/\D/g, "");
  const waMatch =
    verifyDigits.length >= 4 && (digits === verifyDigits || digits.slice(-4) === verifyDigits);

  if (!emailMatch && !waMatch) return null;
  return mapDbOrder(data as unknown as Parameters<typeof mapDbOrder>[0]);
}

export async function uploadPaymentProofToDb(
  orderId: string,
  orderCode: string,
  fileName: string,
  dataUrl: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseAdminConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 60);
  const path = await uploadDataUrlToCustomerBucket(
    dataUrl,
    `proofs/${orderCode}/${Date.now()}-${safeName}`,
  );
  if (!path) return { ok: false, error: "Gagal mengunggah bukti pembayaran." };

  const sb = createSupabaseAdminClient();
  const { error } = await sb
    .from("payments")
    .update({ proof_storage_path: path, status: "pending_verification" })
    .eq("order_id", orderId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
