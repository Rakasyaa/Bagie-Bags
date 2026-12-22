"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { OrderRecord, OrderStatus, PaymentStatus } from "@/types";
import { updateOrderStatusAction } from "@/app/admin/(panel)/actions";
import { AdminSavingToast } from "@/components/admin/AdminSavingToast";
import { Button } from "@/components/ui/Button";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { cn } from "@/lib/cn";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from "@/lib/orders/labels";
import { demoActions } from "@/lib/store/demo-store";
import { useDemoState } from "@/lib/store/use-demo-state";

const ALL_STATUSES: OrderStatus[] = [
  "pending_payment",
  "paid",
  "processing",
  "ready",
  "shipped",
  "completed",
  "cancelled",
];

const ALL_PAYMENT_STATUSES: PaymentStatus[] = [
  "unpaid",
  "pending_verification",
  "paid",
  "failed",
  "refunded",
];

export function AdminOrdersView({
  initialOrders = [],
  liveMode = false,
}: {
  initialOrders?: OrderRecord[];
  liveMode?: boolean;
}) {
  const router = useRouter();
  const demo = useDemoState();
  const ready = liveMode || demo.hydrated;
  const orders = liveMode ? initialOrders : demo.orders;
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  function showToast(type: "success" | "error", text: string) {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 2800);
  }

  function handleStatusChange(orderId: string, status: OrderStatus, paymentStatus?: PaymentStatus) {
    if (!liveMode) {
      demoActions.updateOrderStatus(orderId, status, paymentStatus);
      showToast("success", "Status pesanan diperbarui.");
      return;
    }
    setToast(null);
    startTransition(async () => {
      const res = await updateOrderStatusAction(orderId, status, paymentStatus);
      if (!res.ok) {
        showToast("error", res.error);
        return;
      }
      showToast("success", "Status pesanan berhasil disimpan.");
      router.refresh();
    });
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (
        q &&
        !`${o.code} ${o.shipping.recipientName} ${o.shipping.email} ${o.shipping.whatsapp}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, statusFilter, query]);

  const selected: OrderRecord | null = useMemo(
    () => orders.find((o) => o.id === selectedId) ?? null,
    [orders, selectedId],
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <Eyebrow className="mb-1">Order Management</Eyebrow>
        <h1 className="display text-[clamp(32px,4vw,48px)]">
          Kelola <em>Pesanan.</em>
        </h1>
        <p className="mt-1 text-xs text-ink-soft">
          Perubahan status pesanan langsung tersinkronisasi dan terlihat oleh pelanggan pada halaman
          Pesanan &amp; Guest Order Lookup.
        </p>
      </header>

      <div className="flex flex-col gap-3 rounded-2xl border border-rose bg-ivory p-4 lg:flex-row lg:items-center lg:justify-between">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kode order, nama, email, WA..."
          className="w-full rounded-full border border-rose bg-cream px-4 py-2 text-xs focus:border-ink focus:outline-none lg:w-72"
        />
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={cn(
              "rounded-full px-3 py-1.5 font-mono text-[10px] transition",
              statusFilter === "all"
                ? "bg-ink text-ivory"
                : "border border-rose bg-cream text-ink hover:border-ink",
            )}
          >
            Semua ({orders.length})
          </button>
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "rounded-full px-3 py-1.5 font-mono text-[10px] transition",
                statusFilter === st
                  ? "bg-ink text-ivory"
                  : "border border-rose bg-cream text-ink hover:border-ink",
              )}
            >
              {orderStatusLabel[st]}
            </button>
          ))}
        </div>
      </div>

      {!ready ? (
        <p className="font-mono text-xs text-ink-soft">Memuat pesanan...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-rose bg-ivory p-10 text-center text-xs text-ink-soft">
          Tidak ada pesanan yang cocok dengan filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[1.5rem] border border-rose bg-ivory">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-rose/80 bg-cream/60 font-mono text-[10px] uppercase text-ink-soft">
                <th className="px-4 py-3.5">Order ID / Tanggal</th>
                <th className="px-4 py-3.5">Pelanggan</th>
                <th className="px-4 py-3.5">Item &amp; Customization</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Order Status</th>
                <th className="px-4 py-3.5 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose/50">
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-cream/60">
                  <td className="px-4 py-3.5">
                    <p className="font-mono font-bold">{order.code}</p>
                    <p className="text-[10px] text-ink-soft">{formatDateTime(order.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold">{order.shipping.recipientName}</p>
                    <p className="text-[10px] text-ink-soft">{order.shipping.whatsapp}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="space-y-1">
                      {order.items.map((it, idx) => (
                        <div key={idx}>
                          <span className="font-semibold">
                            {it.name} × {it.quantity}
                          </span>
                          {it.colors.length > 0 ? (
                            <span className="ml-1.5 text-[10px] text-ink-soft">
                              [{it.colors.map((c) => `${c.slot}:${c.name}`).join(", ")}]
                            </span>
                          ) : null}
                          {it.photoFrame ? (
                            <span className="ml-1.5 rounded bg-blush px-1.5 py-0.5 font-mono text-[9px]">
                              +FRAME
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold">{formatRupiah(order.total)}</td>
                  <td className="px-4 py-3.5">
                    <select
                      aria-label={`Payment status ${order.code}`}
                      value={order.paymentStatus}
                      disabled={pending}
                      onChange={(e) =>
                        handleStatusChange(
                          order.id,
                          order.status,
                          e.target.value as PaymentStatus,
                        )
                      }
                      className="rounded-lg border border-rose bg-cream px-2 py-1 text-[11px] focus:border-ink focus:outline-none"
                    >
                      {ALL_PAYMENT_STATUSES.map((ps) => (
                        <option key={ps} value={ps}>
                          {paymentStatusLabel[ps]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      aria-label={`Order status ${order.code}`}
                      value={order.status}
                      disabled={pending}
                      onChange={(e) =>
                        handleStatusChange(order.id, e.target.value as OrderStatus)
                      }
                      className="rounded-lg border border-ink/40 bg-cream px-2 py-1 text-[11px] font-semibold focus:border-ink focus:outline-none"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {orderStatusLabel[st]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedId(order.id)}
                    >
                      Detail
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedId(null);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[1.75rem] border border-rose bg-cream p-6 shadow-2xl md:p-8">
            <div className="flex items-start justify-between border-b border-rose/70 pb-4">
              <div>
                <Eyebrow className="mb-1">Detail Pesanan Admin</Eyebrow>
                <h2 className="font-mono text-lg font-bold">{selected.code}</h2>
                <p className="text-xs text-ink-soft">
                  {formatDateTime(selected.createdAt)} · {paymentMethodLabel[selected.paymentMethod]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="grid size-9 place-items-center rounded-full border border-rose bg-ivory text-sm"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-rose/70 bg-ivory p-4 text-xs">
                <Eyebrow className="mb-1.5">Kontak &amp; Pengambilan</Eyebrow>
                <p className="font-bold">{selected.shipping.recipientName}</p>
                <p className="text-ink-soft">
                  {selected.shipping.whatsapp} · {selected.shipping.email}
                </p>
                <p className="mt-2 text-ink-soft">
                  {[
                    selected.shipping.address,
                    selected.shipping.district ? `Kec. ${selected.shipping.district}` : "",
                    selected.shipping.city,
                    selected.shipping.province,
                    selected.shipping.postalCode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                {selected.shipping.notes ? (
                  <p className="mt-2 italic text-wine">Catatan: &ldquo;{selected.shipping.notes}&rdquo;</p>
                ) : null}
              </div>

              <div className="rounded-2xl border border-rose/70 bg-ivory p-4 text-xs">
                <Eyebrow className="mb-1.5">Bukti Pembayaran</Eyebrow>
                <Badge tone={selected.paymentStatus === "paid" ? "blush" : "muted"}>
                  {paymentStatusLabel[selected.paymentStatus]}
                </Badge>
                {selected.paymentProofUrl ? (
                  <div className="mt-3 flex items-center gap-3">
                    <div className="relative size-16 overflow-hidden rounded-lg border border-rose">
                      <Image
                        src={selected.paymentProofUrl}
                        alt="Bukti bayar"
                        fill
                        unoptimized={selected.paymentProofUrl.startsWith("data:")}
                        className="object-cover"
                      />
                    </div>
                    <p className="text-[11px] text-ink-soft">{selected.paymentProofName}</p>
                  </div>
                ) : (
                  <p className="mt-3 text-[11px] text-ink-soft">
                    Belum ada bukti pembayaran yang diunggah.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <Eyebrow className="mb-1">Detail Item &amp; Foto Customer</Eyebrow>
              {selected.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-rose/70 bg-ivory p-4 text-xs"
                >
                  <div className="space-y-2">
                    <p className="text-sm font-bold">
                      {item.name} × {item.quantity}
                    </p>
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
                            <strong>{c.slot}:</strong> {c.name}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    {item.photoFrame ? (
                      <div className="flex items-center gap-2.5">
                        {item.photoPreviewUrl ? (
                          <div className="relative h-14 w-10 overflow-hidden rounded border border-rose">
                            <Image
                              src={item.photoPreviewUrl}
                              alt="Foto custom customer"
                              fill
                              unoptimized={item.photoPreviewUrl.startsWith("data:")}
                              className="object-cover"
                            />
                          </div>
                        ) : null}
                        <span className="text-[11px] text-ink-soft">
                          Photo Frame · File: {item.photoFileName ?? "-"}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  <p className="font-mono text-sm font-bold">{formatRupiah(item.lineTotal)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      <AdminSavingToast
        pending={pending}
        pendingLabel="Menyimpan status pesanan ke server..."
        notice={toast}
      />
    </div>
  );
}

