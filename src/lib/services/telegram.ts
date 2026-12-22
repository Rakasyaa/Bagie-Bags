/**
 * Server-side Telegram Bot notification service for new orders.
 *
 * Menggunakan Bot API (@Pesanan_bagie_bags_bot) dengan env:
 * - TELEGRAM_BOT_TOKEN (server-only)
 * - TELEGRAM_CHAT_ID   (server-only; mendukung 1 ID atau beberapa ID dipisah koma)
 *
 * Keamanan & keandalan:
 * - Foto di private bucket Supabase (`customer-uploads`) diunduh langsung dari server
 *   lalu dikirim ke Telegram via multipart/form-data.
 * - Deduplikasi dua lapis: in-memory Set + klaim atomik pada `payments.gateway_reference`
 *   agar pesanan yang sama tidak pernah mengirim notifikasi ganda.
 * - Kegagalan Telegram dicatat lewat `console.error` dan TIDAK pernah membatalkan pesanan.
 */
import type { OrderRecord } from "@/types";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from "@/lib/orders/labels";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured, SUPABASE_BUCKETS } from "@/lib/supabase/config";

const TELEGRAM_API_BASE = "https://api.telegram.org";
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_TEXT_LENGTH = 4096;
const MAX_CAPTION_LENGTH = 1024;

/** Guard in-memory untuk mencegah pemanggilan ganda di instance server yang sama. */
const notifiedOrderKeys = new Set<string>();

export interface TelegramFramePhotoInput {
  itemIndex: number;
  productName: string;
  quantity: number;
  colorsText: string;
  fileName: string | null;
  storagePath: string | null;
  fallbackDataUrl?: string | null;
}

export interface NotifyOrderTelegramParams {
  order: OrderRecord;
  paymentProofPath: string | null;
  paymentProofDataUrl?: string | null;
  framePhotos: TelegramFramePhotoInput[];
}

export interface TelegramNotifyResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
}

interface TelegramApiResponse {
  ok: boolean;
  description?: string;
  result?: { message_id?: number };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 24)}\n… (terpotong)`;
}

function getTelegramConfig(): { token: string; chatIds: string[] } | null {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "";
  const rawChatId = process.env.TELEGRAM_CHAT_ID?.trim() ?? "";
  const chatIds = rawChatId
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (!token || chatIds.length === 0) {
    return null;
  }
  return { token, chatIds };
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } | null {
  const match = dataUrl.match(/^data:(image\/([a-zA-Z0-9.+-]+));base64,(.+)$/);
  if (!match) return null;
  const [, mimeType, rawExt, b64] = match;
  const buffer = Buffer.from(b64, "base64");
  const ext = rawExt === "jpeg" ? "jpg" : rawExt.toLowerCase();
  return { blob: new Blob([buffer], { type: mimeType }), ext };
}

async function fetchPrivatePhotoBlob(
  storagePath: string | null,
  fallbackDataUrl?: string | null,
): Promise<{ blob: Blob; ext: string } | null> {
  // Jika data URL sudah tersedia di memori (baru saja diunggah saat checkout),
  // gunakan langsung tanpa mengunduh ulang dari Supabase Storage.
  if (fallbackDataUrl) {
    const inMemory = dataUrlToBlob(fallbackDataUrl);
    if (inMemory) return inMemory;
  }

  if (storagePath && isSupabaseAdminConfigured()) {
    try {
      const sb = createSupabaseAdminClient();
      const { data, error } = await sb.storage
        .from(SUPABASE_BUCKETS.customerUploads)
        .download(storagePath);

      if (!error && data) {
        const ext = storagePath.split(".").pop()?.toLowerCase() || "jpg";
        return { blob: data, ext };
      }

      console.error(
        "[telegram] Gagal mengunduh foto dari private bucket Supabase:",
        storagePath,
        error?.message ?? "unknown error",
      );
    } catch (err) {
      console.error("[telegram] Exception saat mengunduh foto dari Supabase:", storagePath, err);
    }
  }

  return null;
}

function formatShippingLine(order: OrderRecord): string {
  const parts = [
    order.shipping.address,
    order.shipping.district ? `Kec. ${order.shipping.district}` : "",
    order.shipping.city,
    order.shipping.province,
    order.shipping.postalCode,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "Diambil langsung (Self-pickup)";
}

function buildOrderSummaryHtml(
  order: OrderRecord,
  hasPaymentProof: boolean,
  frameCount: number,
): string {
  const lines: string[] = [
    "🛍️ <b>PESANAN BARU — BAGIEE BAGS</b>",
    "",
    `<b>Kode Pesanan:</b> <code>${escapeHtml(order.code)}</code>`,
    `<b>Waktu:</b> ${escapeHtml(formatDateTime(order.createdAt))} WIB`,
    `<b>Status Pesanan:</b> ${escapeHtml(orderStatusLabel[order.status])}`,
    `<b>Pembayaran:</b> ${escapeHtml(paymentMethodLabel[order.paymentMethod])} (${escapeHtml(
      paymentStatusLabel[order.paymentStatus],
    )})`,
    "",
    "👤 <b>Data Pemesan</b>",
    `• Nama: ${escapeHtml(order.shipping.recipientName)}`,
    `• WhatsApp: ${escapeHtml(order.shipping.whatsapp)}`,
    `• Email: ${escapeHtml(order.shipping.email)}`,
    `• Pengambilan: ${escapeHtml(formatShippingLine(order))}`,
  ];

  if (order.shipping.notes) {
    lines.push(`• Catatan: ${escapeHtml(order.shipping.notes)}`);
  }

  lines.push("", "🧶 <b>Detail Item</b>");

  order.items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. <b>${escapeHtml(item.name)}</b> × ${item.quantity} — ${escapeHtml(
        formatRupiah(item.lineTotal),
      )}`,
    );
    if (item.colors.length > 0) {
      const colorText = item.colors.map((c) => `${c.slot}: ${c.name}`).join(" · ");
      lines.push(`   • Warna: ${escapeHtml(colorText)}`);
    }
    if (item.photoFrame) {
      const filePart = item.photoFileName ? ` (${escapeHtml(item.photoFileName)})` : "";
      const addonPart = item.addonPrice > 0 ? ` (+${escapeHtml(formatRupiah(item.addonPrice))})` : "";
      lines.push(`   • Photo Frame: Ya${filePart}${addonPart}`);
    } else {
      lines.push("   • Photo Frame: Tidak");
    }
  });

  lines.push(
    "",
    "💰 <b>Ringkasan Pembayaran</b>",
    `• Subtotal Produk: ${escapeHtml(formatRupiah(order.subtotal))}`,
    `• Tambahan Photo Frame: ${escapeHtml(formatRupiah(order.addonTotal))}`,
    `• <b>Total: ${escapeHtml(formatRupiah(order.total))}</b>`,
    "",
  );

  const attachmentParts: string[] = [];
  if (hasPaymentProof) attachmentParts.push("1 Bukti Pembayaran");
  if (frameCount > 0) attachmentParts.push(`${frameCount} Foto Frame`);

  lines.push(
    `📎 <b>Lampiran Foto:</b> ${
      attachmentParts.length > 0 ? attachmentParts.join(", ") : "Tidak ada lampiran foto"
    }`,
  );

  return truncateText(lines.join("\n"), MAX_TEXT_LENGTH);
}

async function sendTelegramText(
  token: string,
  chatId: string,
  htmlText: string,
): Promise<{ ok: boolean; messageId?: number }> {
  const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: htmlText,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const data = (await res.json().catch(() => null)) as TelegramApiResponse | null;
  if (!res.ok || !data?.ok) {
    console.error(
      "[telegram] sendMessage gagal:",
      { chatId, status: res.status, description: data?.description ?? "unknown" },
    );
    return { ok: false };
  }

  return { ok: true, messageId: data.result?.message_id };
}

async function sendTelegramPhoto(
  token: string,
  chatId: string,
  blob: Blob,
  fileName: string,
  htmlCaption: string,
): Promise<boolean> {
  const formData = new FormData();
  formData.append("chat_id", chatId);
  formData.append("caption", truncateText(htmlCaption, MAX_CAPTION_LENGTH));
  formData.append("parse_mode", "HTML");
  formData.append("photo", blob, fileName);

  const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendPhoto`, {
    method: "POST",
    body: formData,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const data = (await res.json().catch(() => null)) as TelegramApiResponse | null;
  if (!res.ok || !data?.ok) {
    console.error(
      "[telegram] sendPhoto gagal:",
      { chatId, fileName, status: res.status, description: data?.description ?? "unknown" },
    );
    return false;
  }

  return true;
}

/**
 * Klaim atomik di Supabase agar pesanan yang sama tidak mengirim notifikasi ganda
 * meskipun ada concurrent request atau retry across serverless instances.
 */
async function claimOrderNotificationInDb(order: OrderRecord): Promise<"claimed" | "already_sent" | "bypass"> {
  if (!order.persisted || !isSupabaseAdminConfigured()) {
    return "bypass";
  }

  try {
    const sb = createSupabaseAdminClient();
    const claimMarker = `tg_sending:${new Date().toISOString()}`;
    const { data, error } = await sb
      .from("payments")
      .update({ gateway_reference: claimMarker })
      .eq("order_id", order.id)
      .is("gateway_reference", null)
      .select("id");

    if (error) {
      console.error("[telegram] Gagal mengklaim lock notifikasi di database:", error.message);
      return "bypass";
    }

    if (!data || data.length === 0) {
      return "already_sent";
    }

    return "claimed";
  } catch (err) {
    console.error("[telegram] Exception saat klaim lock notifikasi di database:", err);
    return "bypass";
  }
}

async function updateNotificationMarkerInDb(order: OrderRecord, marker: string): Promise<void> {
  if (!order.persisted || !isSupabaseAdminConfigured()) return;
  try {
    const sb = createSupabaseAdminClient();
    const { error } = await sb
      .from("payments")
      .update({ gateway_reference: marker })
      .eq("order_id", order.id);
    if (error) {
      console.error("[telegram] Gagal memperbarui status notifikasi di database:", error.message);
    }
  } catch (err) {
    console.error("[telegram] Exception saat memperbarui status notifikasi:", err);
  }
}

/**
 * Mengirim notifikasi pesanan baru ke Telegram admin (ringkasan detail + foto bukti + foto frame).
 * Fungsi ini dijamin tidak melempar exception agar tidak membatalkan pesanan yang sudah tersimpan.
 */
export async function notifyAdminNewOrder(
  params: NotifyOrderTelegramParams,
): Promise<TelegramNotifyResult> {
  const { order, paymentProofPath, paymentProofDataUrl, framePhotos } = params;
  const dedupeKey = order.id || order.code;

  try {
    const config = getTelegramConfig();
    if (!config) {
      console.warn(
        "[telegram] TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diatur. Notifikasi pesanan",
        order.code,
        "dilewati.",
      );
      return { ok: false, skipped: true, reason: "missing_env" };
    }

    // Layer 1: In-memory deduplication
    if (notifiedOrderKeys.has(dedupeKey)) {
      console.warn("[telegram] Notifikasi ganda dicegah (memory) untuk pesanan:", order.code);
      return { ok: true, skipped: true, reason: "duplicate_memory" };
    }
    notifiedOrderKeys.add(dedupeKey);

    // Layer 2: Persistent atomic deduplication in Supabase
    const claimStatus = await claimOrderNotificationInDb(order);
    if (claimStatus === "already_sent") {
      console.warn("[telegram] Notifikasi ganda dicegah (database) untuk pesanan:", order.code);
      return { ok: true, skipped: true, reason: "duplicate_db" };
    }

    // Unduh foto bukti & foto frame dari server (private bucket Supabase / fallback data URL)
    const proofMedia =
      paymentProofPath || paymentProofDataUrl
        ? await fetchPrivatePhotoBlob(paymentProofPath, paymentProofDataUrl)
        : null;

    const loadedFrames = await Promise.all(
      framePhotos.map(async (frame, idx) => ({
        ...frame,
        frameNumber: idx + 1,
        media: await fetchPrivatePhotoBlob(frame.storagePath, frame.fallbackDataUrl),
      })),
    );

    const availableFrames = loadedFrames.filter((f) => f.media !== null);
    const summaryHtml = buildOrderSummaryHtml(order, Boolean(proofMedia), availableFrames.length);

    let anySent = false;
    let firstMessageId: number | undefined;

    for (const chatId of config.chatIds) {
      // 1. Kirim ringkasan detail pesanan
      const summaryRes = await sendTelegramText(config.token, chatId, summaryHtml);
      if (summaryRes.ok) {
        anySent = true;
        if (!firstMessageId && summaryRes.messageId) {
          firstMessageId = summaryRes.messageId;
        }
      }

      // 2. Kirim foto bukti pembayaran dengan label jelas
      if (proofMedia) {
        const proofFileName =
          order.paymentProofName || `bukti-pembayaran-${order.code}.${proofMedia.ext}`;
        const proofCaption = [
          "🧾 <b>[BUKTI PEMBAYARAN]</b>",
          `Kode Pesanan: <code>${escapeHtml(order.code)}</code>`,
          `Pemesan: ${escapeHtml(order.shipping.recipientName)}`,
          `Metode: ${escapeHtml(paymentMethodLabel[order.paymentMethod])}`,
          `Total: <b>${escapeHtml(formatRupiah(order.total))}</b>`,
        ].join("\n");

        const sentProof = await sendTelegramPhoto(
          config.token,
          chatId,
          proofMedia.blob,
          proofFileName,
          proofCaption,
        );
        if (sentProof) anySent = true;
      } else if (paymentProofPath || paymentProofDataUrl) {
        console.error(
          "[telegram] Foto bukti pembayaran gagal dimuat untuk pesanan:",
          order.code,
        );
      }

      // 3. Kirim setiap foto frame jika tersedia dengan label jelas per item
      for (const frame of availableFrames) {
        if (!frame.media) continue;
        const frameFileName =
          frame.fileName || `foto-frame-${order.code}-${frame.frameNumber}.${frame.media.ext}`;
        const captionLines = [
          `🖼️ <b>[FOTO FRAME #${frame.frameNumber}]</b>`,
          `Kode Pesanan: <code>${escapeHtml(order.code)}</code>`,
          `Item #${frame.itemIndex}: <b>${escapeHtml(frame.productName)}</b> (×${frame.quantity})`,
        ];
        if (frame.colorsText) {
          captionLines.push(`Warna: ${escapeHtml(frame.colorsText)}`);
        }
        if (frame.fileName) {
          captionLines.push(`File: ${escapeHtml(frame.fileName)}`);
        }

        const sentFrame = await sendTelegramPhoto(
          config.token,
          chatId,
          frame.media.blob,
          frameFileName,
          captionLines.join("\n"),
        );
        if (sentFrame) anySent = true;
      }
    }

    if (anySent) {
      await updateNotificationMarkerInDb(
        order,
        `tg_sent:${firstMessageId ?? "ok"}:${new Date().toISOString()}`,
      );
      return { ok: true };
    }

    await updateNotificationMarkerInDb(order, `tg_failed:${new Date().toISOString()}`);
    console.error("[telegram] Seluruh pengiriman notifikasi gagal untuk pesanan:", order.code);
    return { ok: false, reason: "send_failed" };
  } catch (err) {
    console.error("[telegram] Error tidak terduga saat mengirim notifikasi pesanan:", order.code, err);
    return { ok: false, reason: "unexpected_error" };
  }
}
