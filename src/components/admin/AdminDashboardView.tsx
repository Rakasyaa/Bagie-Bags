"use client";

import Link from "next/link";
import type { CustomerProfile, OrderRecord, Product } from "@/types";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/orders/labels";
import { useDemoState } from "@/lib/store/use-demo-state";

export function AdminDashboardView({
  initialProducts = [],
  initialCustomers = [],
  initialOrders = [],
  liveMode = false,
}: {
  initialProducts?: Product[];
  initialCustomers?: CustomerProfile[];
  initialOrders?: OrderRecord[];
  liveMode?: boolean;
}) {
  const demo = useDemoState();
  const ready = liveMode || demo.hydrated;
  const products = liveMode ? initialProducts : demo.products;
  const customers = liveMode ? initialCustomers : demo.customers;
  const orders = liveMode ? initialOrders : demo.orders;

  const totalProducts = products.length;
  const totalCustomers = customers.length;
  const totalOrders = orders.length;
  const pendingPayment = orders.filter((o) => o.status === "pending_payment").length;
  const processingOrders = orders.filter(
    (o) => o.status === "paid" || o.status === "processing" || o.status === "ready",
  ).length;
  const totalSales = orders
    .filter((o) => o.status !== "cancelled" && o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.total, 0);

  const metrics = [
    { label: "Total Produk", value: String(totalProducts), note: `${products.filter((p) => p.status === "active").length} aktif` },
    { label: "Total Pelanggan", value: String(totalCustomers), note: "Akun terdaftar" },
    { label: "Total Pesanan", value: String(totalOrders), note: "Termasuk guest order" },
    { label: "Menunggu Pembayaran", value: String(pendingPayment), note: "Perlu tindak lanjut", highlight: pendingPayment > 0 },
    { label: "Sedang Diproses", value: String(processingOrders), note: "Paid / Processing / Ready" },
    { label: "Total Penjualan", value: formatRupiah(totalSales), note: "Pesanan berstatus Lunas", accent: true },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow className="mb-1">Ringkasan Operasional</Eyebrow>
          <h1 className="display text-[clamp(34px,4vw,52px)]">
            Admin <em>Dashboard.</em>
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/products"
            className="rounded-full bg-ink px-4 py-2 text-xs font-bold text-ivory transition hover:bg-wine"
          >
            + Kelola Produk
          </Link>
          <Link
            href="/admin/orders"
            className="rounded-full border border-ink px-4 py-2 text-xs font-bold transition hover:bg-ink hover:text-ivory"
          >
            Semua Pesanan →
          </Link>
        </div>
      </header>

      {!ready ? (
        <div className="py-12 font-mono text-xs text-ink-soft">Memuat ringkasan...</div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Ringkasan toko">
            {metrics.map((m) => (
              <article
                key={m.label}
                className={
                  m.accent
                    ? "rounded-[1.5rem] bg-brand p-5 text-ivory"
                    : "rounded-[1.5rem] border border-rose bg-ivory p-5"
                }
              >
                <p className={m.accent ? "eyebrow mb-2 text-blush" : "eyebrow mb-2 text-ink-soft"}>
                  {m.label}
                </p>
                <p className="font-mono text-3xl font-bold tracking-tight">{m.value}</p>
                <p
                  className={
                    m.accent
                      ? "mt-2 text-xs text-blush"
                      : m.highlight
                        ? "mt-2 text-xs font-medium text-brand"
                        : "mt-2 text-xs text-ink-soft"
                  }
                >
                  {m.note}
                </p>
              </article>
            ))}
          </section>

          <section className="rounded-[1.75rem] border border-rose bg-ivory p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <Eyebrow className="mb-1">Aktivitas Terbaru</Eyebrow>
                <h2 className="text-xl font-bold tracking-[-0.03em]">Pesanan Terbaru</h2>
              </div>
              <Link
                href="/admin/orders"
                className="text-xs font-bold underline underline-offset-4 hover:text-brand"
              >
                Kelola semua →
              </Link>
            </div>

            {orders.length === 0 ? (
              <p className="py-8 text-center text-xs text-ink-soft">
                Belum ada pesanan masuk di database.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-rose/80 font-mono text-[10px] uppercase text-ink-soft">
                      <th className="py-3 pr-4">Order ID</th>
                      <th className="py-3 pr-4">Pelanggan</th>
                      <th className="py-3 pr-4">Produk</th>
                      <th className="py-3 pr-4">Total</th>
                      <th className="py-3 pr-4">Pembayaran</th>
                      <th className="py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rose/40">
                    {orders.slice(0, 6).map((order) => (
                      <tr key={order.id} className="hover:bg-cream/80">
                        <td className="py-3.5 pr-4 font-mono font-bold">
                          {order.code}
                          <p className="font-sans text-[10px] font-normal text-ink-soft">
                            {formatDateTime(order.createdAt)}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold">{order.shipping.recipientName}</p>
                          <p className="text-[11px] text-ink-soft">
                            {order.isGuest ? "Guest" : "Customer"} · {order.shipping.whatsapp}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          {order.items.map((it) => `${it.name} (${it.quantity}×)`).join(", ")}
                        </td>
                        <td className="py-3.5 pr-4 font-mono font-bold">
                          {formatRupiah(order.total)}
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge tone={order.paymentStatus === "paid" ? "blush" : "muted"}>
                            {paymentStatusLabel[order.paymentStatus]}
                          </Badge>
                        </td>
                        <td className="py-3.5">
                          <Badge tone={order.status === "cancelled" ? "brand" : "ink"}>
                            {orderStatusLabel[order.status]}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
