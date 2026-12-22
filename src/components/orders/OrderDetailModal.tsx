"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { OrderItemSnapshot, OrderRecord, OrderStatus } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { cn } from "@/lib/cn";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { preparePhoto } from "@/lib/images/prepare-photo";
import { orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from "@/lib/orders/labels";
import { demoActions } from "@/lib/store/demo-store";
import { uploadPaymentProofAction } from "@/app/(storefront)/cart/actions";

const TIMELINE_STEPS: OrderStatus[] = [
  "pending_payment",
  "paid",
  "processing",
  "ready",
  "shipped",
  "completed",
];

function buildReuseUrl(item: OrderItemSnapshot): string {
  const params = new URLSearchParams();
  for (const c of item.colors) {
    params.set(c.slot.toLowerCase(), c.optionId);
  }
  if (item.photoFrame) params.set("frame", "1");
  const qs = params.toString();
  return `/products/${item.slug}${qs ? `?${qs}` : ""}`;
}

export function OrderDetailModal({
  order,
  onClose,
}: {
  order: OrderRecord;
  onClose: () => void;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadMsg, setUploadMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );
  const [uploadingStage, setUploadingStage] = useState<string | null>(null);
  const uploading = uploadingStage !== null;

  const currentIdx = TIMELINE_STEPS.indexOf(order.status);

  async function handleProofUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingStage("Menyiapkan gambar bukti bayar...");
    setUploadMsg(null);
    try {
      const res = await preparePhoto(file, {
        maxBytes: 5 * 1024 * 1024,
        acceptedTypes: ["image/jpeg", "image/png", "image/webp"],
      });
      if (!res.ok) {
        setUploadMsg({ type: "error", text: res.error });
        return;
      }
      if (order.persisted) {
        setUploadingStage("Mengunggah bukti pembayaran ke server...");
        const up = await uploadPaymentProofAction(
          order.id,
          order.code,
          res.photo.fileName,
          res.photo.previewDataUrl,
        );
        if (!up.ok) {
          setUploadMsg({ type: "error", text: up.error });
          return;
        }
        setUploadMsg({
          type: "success",
          text: "Bukti pembayaran berhasil diterima server! Status pembayaran kini Menunggu Verifikasi Admin.",
        });
        router.refresh();
        return;
      }
      demoActions.attachPaymentProof(order.id, res.photo.fileName, res.photo.previewDataUrl);
      setUploadMsg({
        type: "success",
        text: "Bukti pembayaran berhasil diunggah. Status pembayaran kini Menunggu Verifikasi Admin.",
      });
    } catch {
      setUploadMsg({
        type: "error",
        text: "Gagal mengunggah bukti pembayaran. Periksa koneksi internetmu lalu coba lagi.",
      });
    } finally {
      setUploadingStage(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail pesanan ${order.code}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[1.75rem] border border-rose bg-cream p-6 shadow-2xl md:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-rose/70 pb-5">
          <div>
            <Eyebrow className="mb-1">Detail Pesanan</Eyebrow>
            <h2 className="font-mono text-lg font-bold tracking-tight">{order.code}</h2>
            <p className="mt-1 text-xs text-ink-soft">{formatDateTime(order.createdAt)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail pesanan"
            className="grid size-9 place-items-center rounded-full border border-rose bg-ivory text-sm transition hover:bg-blush"
          >
            ✕
          </button>
        </div>

        {/* Status & Timeline */}
        <div className="mt-5 rounded-2xl border border-rose/70 bg-ivory p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={order.status === "cancelled" ? "brand" : "ink"}>
                {orderStatusLabel[order.status]}
              </Badge>
              <Badge tone={order.paymentStatus === "paid" ? "blush" : "muted"}>
                Pembayaran: {paymentStatusLabel[order.paymentStatus]}
              </Badge>
            </div>
            <span className="font-mono text-[10px] text-ink-soft">
              {paymentMethodLabel[order.paymentMethod]}
            </span>
          </div>

          {order.status !== "cancelled" ? (
            <ol className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {TIMELINE_STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                return (
                  <li key={step} className="text-center">
                    <div
                      className={cn(
                        "mx-auto mb-1.5 h-1.5 w-full rounded-full",
                        done ? "bg-brand" : "bg-rose/40",
                      )}
                    />
                    <span
                      className={cn(
                        "block font-mono text-[9px] leading-tight",
                        done ? "font-medium text-ink" : "text-ink-soft/70",
                      )}
                    >
                      {orderStatusLabel[step]}
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mt-3 text-xs text-brand">Pesanan ini telah dibatalkan.</p>
          )}
        </div>

        {/* Upload Payment Proof (manual simulation) */}
        {order.paymentStatus !== "paid" && order.status !== "cancelled" ? (
          <div className="mt-4 rounded-2xl border border-dashed border-rose bg-blush-soft/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold">Bukti Pembayaran Manual</p>
                <p className="mt-0.5 text-[11px] text-ink-soft">
                  {order.paymentProofName
                    ? `Terunggah: ${order.paymentProofName} — menunggu verifikasi admin.`
                    : "Unggah screenshot transfer/QRIS agar admin dapat memverifikasi pembayaranmu."}
                </p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleProofUpload}
                className="sr-only"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? (
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-3 rounded-full border-[1.5px] border-current border-t-transparent animate-spin"
                    />
                    Mengunggah...
                  </span>
                ) : order.paymentProofName ? (
                  "Ganti Bukti"
                ) : (
                  "Unggah Bukti"
                )}
              </Button>
            </div>
            {uploadingStage ? (
              <p
                role="status"
                className="mt-2.5 flex items-center gap-2 rounded-xl bg-ivory px-3 py-2 text-[11px] font-medium text-ink"
              >
                <span
                  aria-hidden="true"
                  className="size-3 shrink-0 rounded-full border-[1.5px] border-brand border-t-transparent animate-spin"
                />
                <span>{uploadingStage} Mohon jangan tutup jendela ini.</span>
              </p>
            ) : null}
            {uploadMsg ? (
              <p
                role="status"
                className={cn(
                  "mt-2 text-[11px] font-medium",
                  uploadMsg.type === "error" ? "text-brand" : "text-wine",
                )}
              >
                {uploadMsg.type === "success" ? "✓ " : ""}
                {uploadMsg.text}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Items */}
        <div className="mt-6 space-y-3">
          <Eyebrow className="mb-2">Item & Konfigurasi</Eyebrow>
          {order.items.map((item, idx) => (
            <div
              key={`${item.productId}-${idx}`}
              className="flex flex-col gap-3 rounded-2xl border border-rose/70 bg-ivory p-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold">{item.name}</p>
                  <span className="font-mono text-xs text-ink-soft">× {item.quantity}</span>
                </div>

                {item.colors.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {item.colors.map((c) => (
                      <span
                        key={c.slot}
                        className="inline-flex items-center gap-1 rounded-full border border-rose/60 bg-cream px-2.5 py-0.5 text-[11px]"
                      >
                        <span
                          className="size-2.5 rounded-full border border-ink/20"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span className="font-mono text-[10px]">{c.slot}:</span> {c.name}
                      </span>
                    ))}
                  </div>
                ) : null}

                {item.photoFrame ? (
                  <div className="flex items-center gap-2 text-[11px] text-ink-soft">
                    {item.photoPreviewUrl ? (
                      <span className="relative size-8 overflow-hidden rounded border border-rose">
                        <Image
                          src={item.photoPreviewUrl}
                          alt="Foto frame"
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </span>
                    ) : null}
                    <span>
                      + Photo Frame{" "}
                      {item.photoFileName ? `(${item.photoFileName})` : ""}
                    </span>
                  </div>
                ) : null}

                <Link
                  href={buildReuseUrl(item)}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-brand underline-offset-4 hover:underline"
                >
                  Beli ulang / pakai konfigurasi ini →
                </Link>
              </div>

              <p className="shrink-0 font-mono text-sm font-medium">
                {formatRupiah(item.lineTotal)}
              </p>
            </div>
          ))}
        </div>

        {/* Shipping & Total */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-rose/70 bg-ivory p-4 text-xs leading-relaxed">
            <Eyebrow className="mb-2">Pengambilan / Pengiriman</Eyebrow>
            <p className="font-bold">{order.shipping.recipientName}</p>
            <p className="text-ink-soft">
              {order.shipping.whatsapp} · {order.shipping.email}
            </p>
            <p className="mt-2 text-ink-soft">
              {[
                order.shipping.address,
                order.shipping.district ? `Kec. ${order.shipping.district}` : "",
                order.shipping.city,
                order.shipping.province,
                order.shipping.postalCode,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            {order.shipping.notes ? (
              <p className="mt-2 italic text-ink-soft">Catatan: &ldquo;{order.shipping.notes}&rdquo;</p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-rose/70 bg-ivory p-4 text-xs">
            <Eyebrow className="mb-2">Ringkasan Pembayaran</Eyebrow>
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal Produk</dt>
                <dd className="font-mono">{formatRupiah(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">Tambahan Photo Frame</dt>
                <dd className="font-mono">{formatRupiah(order.addonTotal)}</dd>
              </div>
              <div className="flex justify-between border-t border-rose/60 pt-2 text-sm font-bold">
                <dt>Total</dt>
                <dd className="font-mono">{formatRupiah(order.total)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

