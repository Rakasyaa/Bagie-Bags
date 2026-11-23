/**
 * Order service (server-side).
 *
 * Semua harga & validasi dihitung ulang di server dari data katalog — client
 * hanya mengirim ID produk, ID warna, dan quantity.
 *
 * PENTING: selama Supabase belum dikonfigurasi, order TIDAK disimpan permanen
 * (`persisted: false`) dan status pembayaran selalu "unpaid". Pembayaran tidak
 * pernah dianggap berhasil hanya karena user menekan tombol.
 */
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
import { getColorOptions, getProductsByIds, getStoreSettings } from "@/lib/services/catalog";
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

export async function createOrderPreview(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const fieldErrors = validateCheckout(input.contact);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Periksa kembali data pengiriman.", fieldErrors };
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, message: "Keranjang kosong." };
  }
  if (input.items.length > MAX_LINES) {
    return { ok: false, message: "Jumlah item terlalu banyak untuk satu pesanan." };
  }

  const settings = await getStoreSettings();
  const products = await getProductsByIds(input.items.map((i) => i.productId));
  const colorOptions = await getColorOptions();

  const itemErrors: string[] = [];
  const items: OrderItemSnapshot[] = [];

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

    const photoFrame = product.customization.photoFrame === "required" ? true : Boolean(line.photoFrame);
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
  }

  if (itemErrors.length > 0) {
    return { ok: false, message: "Beberapa item di keranjang perlu diperbarui.", itemErrors };
  }

  const subtotal = items.reduce((sum, i) => sum + i.basePrice * i.quantity, 0);
  const addonTotal = items.reduce((sum, i) => sum + i.addonPrice * i.quantity, 0);
  const now = new Date();
  const iso = now.toISOString();

  const order: OrderRecord = {
    id: `ord-${crypto.randomUUID().slice(0, 8)}`,
    code: generateOrderCode(now),
    userId: input.userId ?? null,
    isGuest: !input.userId,
    status: "pending_payment",
    paymentStatus: "unpaid",
    paymentMethod: input.contact.paymentMethod as PaymentMethod,
    paymentProofUrl: null,
    paymentProofName: null,
    items,
    subtotal,
    addonTotal,
    total: subtotal + addonTotal,
    shipping: {
      recipientName: input.contact.recipientName.trim(),
      email: input.contact.email.trim(),
      whatsapp: normalizePhone(input.contact.whatsapp.trim()),
      address: input.contact.address.trim(),
      district: input.contact.district.trim(),
      city: input.contact.city.trim(),
      province: input.contact.province,
      postalCode: input.contact.postalCode.trim(),
      notes: input.contact.notes.trim(),
    },
    createdAt: iso,
    updatedAt: iso,
    // TODO(Phase 5): simpan ke tabel orders / order_items / payments, unggah foto
    // photo frame ke bucket `customer-uploads`, lalu set persisted = true.
    persisted: false,
  };

  return { ok: true, order };
}
