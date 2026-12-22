"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, use, useMemo, useState, useTransition } from "react";
import type { CustomerProfile, OrderRecord, OrderStatus } from "@/types";
import { lookupGuestOrderAction } from "@/app/(storefront)/cart/actions";
import type { CartAccountPayload } from "@/app/(storefront)/cart/page";
import { OrderDetailModal } from "@/components/orders/OrderDetailModal";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductImage } from "@/components/ui/ProductImage";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { OrdersTabSkeleton } from "@/components/ui/Skeletons";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { cartActions } from "@/lib/cart/cart-store";
import { useCart } from "@/lib/cart/use-cart";
import { cn } from "@/lib/cn";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/orders/labels";
import { useDemoState } from "@/lib/store/use-demo-state";

type MainTab = "cart" | "orders";
type OrderFilter =
  | "all"
  | "pending_payment"
  | "paid"
  | "processing"
  | "ready_shipped"
  | "completed"
  | "cancelled";

const ORDER_FILTERS: Array<{ value: OrderFilter; label: string }> = [
  { value: "all", label: "All Orders" },
  { value: "pending_payment", label: "Waiting for Payment" },
  { value: "paid", label: "Paid" },
  { value: "processing", label: "Processing" },
  { value: "ready_shipped", label: "Ready / Shipped" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function matchesOrderFilter(status: OrderStatus, filter: OrderFilter): boolean {
  if (filter === "all") return true;
  if (filter === "ready_shipped") return status === "ready" || status === "shipped";
  return status === filter;
}

const EMPTY_ACCOUNT_PROMISE: Promise<CartAccountPayload> = Promise.resolve({
  user: null,
  orders: [],
});

function OrdersTabButtonLabel({
  liveAuth,
  accountDataPromise,
  active,
}: {
  liveAuth: boolean;
  accountDataPromise: Promise<CartAccountPayload>;
  active: boolean;
}) {
  const demo = useDemoState();
  const serverData = use(accountDataPromise);
  const currentUser = liveAuth ? serverData.user : demo.currentUser;
  const orderCount = liveAuth
    ? serverData.orders.length
    : currentUser
      ? demo.orders.filter((o) => o.userId === currentUser.id).length
      : 0;

  return (
    <>
      <span>{currentUser ? "My Orders" : "Lacak Pesanan"}</span>
      {currentUser ? (
        <span
          className={cn(
            "rounded-full px-2 py-0.5 font-mono text-[10px]",
            active ? "bg-blush text-ink" : "bg-blush-soft text-ink",
          )}
        >
          {orderCount}
        </span>
      ) : null}
    </>
  );
}

function CartSummaryLoginCta({
  liveAuth,
  accountDataPromise,
}: {
  liveAuth: boolean;
  accountDataPromise: Promise<CartAccountPayload>;
}) {
  const demo = useDemoState();
  const serverData = use(accountDataPromise);
  const currentUser = liveAuth ? serverData.user : demo.currentUser;

  if (currentUser) return null;
  return (
    <ButtonLink
      href="/account?next=/checkout"
      variant="outline"
      size="md"
      className="w-full"
    >
      Login / Daftar Dulu
    </ButtonLink>
  );
}

function OrdersTabContent({
  liveMode,
  liveAuth,
  accountDataPromise,
}: {
  liveMode: boolean;
  liveAuth: boolean;
  accountDataPromise: Promise<CartAccountPayload>;
}) {
  const serverData = use(accountDataPromise);
  const demo = useDemoState();

  const currentUser: CustomerProfile | null = liveAuth ? serverData.user : demo.currentUser;
  const ordersReady = liveAuth || demo.hydrated;
  const orders: OrderRecord[] = liveAuth ? serverData.orders : demo.orders;

  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedLiveOrder, setSelectedLiveOrder] = useState<OrderRecord | null>(null);

  // Guest Order Lookup state
  const [lookupCode, setLookupCode] = useState("");
  const [lookupVerify, setLookupVerify] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [guestFoundCode, setGuestFoundCode] = useState<string | null>(null);
  const [guestFoundLive, setGuestFoundLive] = useState<OrderRecord | null>(null);
  const [lookupPending, startLookup] = useTransition();

  const allUserOrders = useMemo(() => {
    if (!currentUser) return [];
    return liveAuth ? orders : orders.filter((o) => o.userId === currentUser.id);
  }, [currentUser, liveAuth, orders]);

  const userOrders = useMemo(() => {
    return allUserOrders.filter((o) => matchesOrderFilter(o.status, orderFilter));
  }, [allUserOrders, orderFilter]);

  const guestFoundOrder = useMemo(() => {
    if (liveMode) return guestFoundLive;
    if (!guestFoundCode) return null;
    return orders.find((o) => o.code === guestFoundCode) ?? null;
  }, [guestFoundCode, guestFoundLive, liveMode, orders]);

  const selectedOrder: OrderRecord | null = useMemo(() => {
    if (selectedLiveOrder) return selectedLiveOrder;
    if (!selectedOrderId) return null;
    return orders.find((o) => o.id === selectedOrderId) ?? null;
  }, [orders, selectedLiveOrder, selectedOrderId]);

  function handleGuestLookup(e: React.FormEvent) {
    e.preventDefault();
    setLookupError(null);
    setGuestFoundCode(null);
    setGuestFoundLive(null);

    const code = lookupCode.trim().toUpperCase();
    const verify = lookupVerify.trim().toLowerCase();

    if (!code || !verify) {
      setLookupError("Masukkan kode pesanan dan email atau 4 digit terakhir WhatsApp.");
      return;
    }

    if (liveMode) {
      startLookup(async () => {
        const res = await lookupGuestOrderAction(code, verify);
        if (!res.ok) {
          setLookupError(res.error);
          return;
        }
        setGuestFoundLive(res.order);
      });
      return;
    }

    const match = orders.find((o) => {
      if (o.code.toUpperCase() !== code) return false;
      const emailMatch = o.shipping.email.toLowerCase() === verify;
      const digits = o.shipping.whatsapp.replace(/\D/g, "");
      const waLast4 = digits.slice(-4);
      const verifyDigits = verify.replace(/\D/g, "");
      const waMatch = verifyDigits.length >= 4 && (digits === verifyDigits || waLast4 === verifyDigits);
      return emailMatch || waMatch;
    });

    if (!match) {
      setLookupError(
        "Pesanan tidak ditemukan atau informasi verifikasi tidak cocok. Coba kode demo: BGE-261122-G7R3V dengan email sinta@guest.demo.",
      );
      return;
    }

    setGuestFoundCode(match.code);
  }

  if (!ordersReady) {
    return <OrdersTabSkeleton />;
  }

  return (
    <>
      {currentUser ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Eyebrow className="mb-1">Riwayat Pesanan Akun</Eyebrow>
              <p className="text-sm text-ink-soft">
                Menampilkan pesanan milik <strong>{currentUser.fullName}</strong> (
                {currentUser.email}).
              </p>
            </div>
            <Link
              href="/account"
              className="text-xs font-bold underline underline-offset-4 hover:text-brand"
            >
              Kelola Profil & Alamat →
            </Link>
          </div>

          {/* Status Filter Tabs */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter status pesanan">
            {ORDER_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                role="tab"
                aria-selected={orderFilter === f.value}
                onClick={() => setOrderFilter(f.value)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 font-mono text-[10px] transition",
                  orderFilter === f.value
                    ? "border-ink bg-ink text-ivory"
                    : "border-rose bg-cream text-ink hover:border-ink",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {userOrders.length === 0 ? (
            <EmptyState
              title="Belum ada pesanan di status ini."
              description="Pesanan yang kamu buat saat login akan otomatis tercatat di sini."
              action={
                <ButtonLink href="/products" arrow="→">
                  Mulai Belanja
                </ButtonLink>
              }
            />
          ) : (
            <div className="space-y-4">
              {userOrders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-[1.5rem] border border-rose/80 bg-cream p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose/50 pb-4">
                    <div>
                      <p className="font-mono text-sm font-bold">{order.code}</p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={order.status === "cancelled" ? "brand" : "ink"}>
                        {orderStatusLabel[order.status]}
                      </Badge>
                      <Badge tone={order.paymentStatus === "paid" ? "blush" : "muted"}>
                        {paymentStatusLabel[order.paymentStatus]}
                      </Badge>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      {order.items.map((it, idx) => (
                        <p key={idx} className="text-sm">
                          <strong>{it.name}</strong>{" "}
                          <span className="font-mono text-xs text-ink-soft">
                            × {it.quantity}
                          </span>
                          {it.colors.length > 0 ? (
                            <span className="ml-2 text-xs text-ink-soft">
                              ({it.colors.map((c) => c.name).join(" / ")})
                            </span>
                          ) : null}
                        </p>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-5 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="font-mono text-[10px] text-ink-soft">TOTAL</p>
                        <p className="font-mono text-base font-bold">
                          {formatRupiah(order.total)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedOrderId(order.id)}
                      >
                        View Detail
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* GUEST ORDER LOOKUP — never shows other users' orders */
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="rounded-[1.75rem] border border-rose bg-cream p-6 md:p-8">
            <Eyebrow>Guest Order Lookup</Eyebrow>
            <h2 className="display text-3xl">
              Cek status <em>pesananmu.</em>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Demi privasi, riwayat pesanan seluruh pengguna tidak ditampilkan ke tamu. Masukkan{" "}
              <strong>Kode Pesanan</strong> dan <strong>Email atau 4 digit terakhir WhatsApp</strong>{" "}
              yang digunakan saat checkout.
            </p>

            <form onSubmit={handleGuestLookup} className="mt-6 space-y-4">
              <div>
                <label htmlFor="lookup-code" className="eyebrow mb-1.5 block">
                  Kode Pesanan
                </label>
                <input
                  id="lookup-code"
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="Contoh: BGE-261122-G7R3V"
                  className="w-full rounded-xl border border-rose bg-ivory px-4 py-3 font-mono text-xs focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lookup-verify" className="eyebrow mb-1.5 block">
                  Email atau 4 Digit Terakhir WhatsApp
                </label>
                <input
                  id="lookup-verify"
                  type="text"
                  value={lookupVerify}
                  onChange={(e) => setLookupVerify(e.target.value)}
                  placeholder="Contoh: sinta@guest.demo atau 5678"
                  className="w-full rounded-xl border border-rose bg-ivory px-4 py-3 text-xs focus:border-ink focus:outline-none"
                />
              </div>

              {lookupError ? (
                <p role="alert" className="rounded-xl bg-brand/5 px-4 py-2.5 text-xs text-brand">
                  {lookupError}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button type="submit" disabled={lookupPending} arrow="→">
                  {lookupPending ? "Mencari..." : "Cek Pesanan"}
                </Button>
                <Link
                  href="/account"
                  className="text-xs font-bold underline underline-offset-4 hover:text-brand"
                >
                  Atau login untuk lihat semua pesananmu
                </Link>
              </div>
            </form>

            {!liveMode ? (
              <p className="mt-5 rounded-xl bg-blush-soft px-3.5 py-2.5 text-[11px] text-wine">
                <strong>Demo lookup:</strong> Kode <code className="font-mono">BGE-261122-G7R3V</code>{" "}
                + verifikasi <code className="font-mono">sinta@guest.demo</code> (atau{" "}
                <code className="font-mono">5678</code>). Pesanan baru dari Checkout juga langsung
                bisa dilacak di sini!
              </p>
            ) : null}
          </div>

          {guestFoundOrder ? (
            <article className="animate-fade-up rounded-[1.5rem] border border-ink bg-cream p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose/60 pb-4">
                <div>
                  <p className="font-mono text-sm font-bold">{guestFoundOrder.code}</p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {formatDateTime(guestFoundOrder.createdAt)} ·{" "}
                    {guestFoundOrder.shipping.recipientName}
                  </p>
                </div>
                <Badge tone="ink">{orderStatusLabel[guestFoundOrder.status]}</Badge>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-ink-soft">
                    {guestFoundOrder.items.length} jenis produk ·{" "}
                    {paymentStatusLabel[guestFoundOrder.paymentStatus]}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {formatRupiah(guestFoundOrder.total)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (liveMode) setSelectedLiveOrder(guestFoundOrder);
                    else setSelectedOrderId(guestFoundOrder.id);
                  }}
                >
                  View Detail
                </Button>
              </div>
            </article>
          ) : null}
        </div>
      )}

      {selectedOrder ? (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => {
            setSelectedOrderId(null);
            setSelectedLiveOrder(null);
          }}
        />
      ) : null}
    </>
  );
}

export function CartAndOrdersView({
  liveMode = false,
  liveAuth = false,
  accountDataPromise = EMPTY_ACCOUNT_PROMISE,
}: {
  liveMode?: boolean;
  liveAuth?: boolean;
  accountDataPromise?: Promise<CartAccountPayload>;
}) {
  const searchParams = useSearchParams();
  const initialTab: MainTab = searchParams.get("tab") === "orders" ? "orders" : "cart";

  const { items, hydrated: cartHydrated, summary } = useCart();
  const [tab, setTab] = useState<MainTab>(initialTab);

  return (
    <section className="bg-ivory px-[5%] pb-24 pt-10">
      <div className="mx-auto max-w-6xl">
        {/* Main Tabs: Shopping Cart vs My Orders */}
        <div
          className="mb-10 flex flex-wrap gap-2 border-b border-rose/80 pb-4"
          role="tablist"
          aria-label="Aktivitas belanja"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "cart"}
            onClick={() => setTab("cart")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition",
              tab === "cart"
                ? "bg-ink text-ivory"
                : "border border-rose bg-cream text-ink hover:border-ink",
            )}
          >
            Shopping Cart
            <span
              className={cn(
                "rounded-full px-2 py-0.5 font-mono text-[10px]",
                tab === "cart" ? "bg-brand text-white" : "bg-blush text-ink",
              )}
            >
              {summary.itemCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "orders"}
            onClick={() => setTab("orders")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition",
              tab === "orders"
                ? "bg-ink text-ivory"
                : "border border-rose bg-cream text-ink hover:border-ink",
            )}
          >
            <Suspense
              fallback={
                <span className="inline-flex items-center gap-1.5">
                  <span>Pesanan</span>
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full border-[1.5px] border-current border-t-transparent animate-spin opacity-60"
                  />
                </span>
              }
            >
              <OrdersTabButtonLabel
                liveAuth={liveAuth}
                accountDataPromise={accountDataPromise}
                active={tab === "orders"}
              />
            </Suspense>
          </button>
        </div>

        {/* TAB A: SHOPPING CART (tampil instan dari localStorage tanpa menunggu server) */}
        {tab === "cart" ? (
          !cartHydrated ? (
            <div className="py-16 text-center font-mono text-xs text-ink-soft">
              Memuat keranjang...
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="Keranjangmu masih kosong."
              description="Yuk, pilih charm favoritmu, padukan 3 warna benang, dan buat tasmu terasa makin personal."
              action={
                <ButtonLink href="/products" arrow="→">
                  Lihat Produk
                </ButtonLink>
              }
            />
          ) : (
            <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-start">
              {/* Item List */}
              <div className="space-y-4">
                {items.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col gap-4 rounded-[1.5rem] border border-rose/80 bg-cream p-4 sm:flex-row sm:p-5"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      className="relative aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-xl bg-blush sm:w-28"
                    >
                      <ProductImage
                        src={item.image}
                        alt={item.name}
                        name={item.name}
                        sizes="112px"
                        className="h-full w-full"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <Link
                              href={`/products/${item.slug}`}
                              className="text-base font-bold hover:text-brand"
                            >
                              {item.name}
                            </Link>
                            <p className="mt-0.5 font-mono text-[11px] text-ink-soft">
                              {formatRupiah(item.basePrice)}
                              {item.addonPrice > 0
                                ? ` + ${formatRupiah(item.addonPrice)} photo frame`
                                : ""}
                            </p>
                          </div>
                          <p className="font-mono text-sm font-bold">
                            {formatRupiah(item.unitPrice * item.quantity)}
                          </p>
                        </div>

                        {/* Customization details */}
                        {item.customization.colors.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {item.customization.colors.map((c) => (
                              <span
                                key={c.slot}
                                className="inline-flex items-center gap-1.5 rounded-full border border-rose/70 bg-ivory px-2.5 py-1 text-[11px]"
                              >
                                <span
                                  className="size-3 rounded-full border border-ink/20"
                                  style={{ backgroundColor: c.hex }}
                                />
                                <strong className="font-mono text-[10px]">{c.slot}:</strong>{" "}
                                {c.name}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        {item.customization.photoFrame.selected ? (
                          <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-ivory p-2.5">
                            {item.customization.photoFrame.photo ? (
                              <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded border border-rose">
                                <Image
                                  src={item.customization.photoFrame.photo.previewDataUrl}
                                  alt="Preview foto"
                                  fill
                                  unoptimized
                                  className="object-cover"
                                />
                              </div>
                            ) : null}
                            <div className="min-w-0 text-[11px]">
                              <p className="font-bold">Custom Photo Frame</p>
                              <p className="truncate text-ink-soft">
                                {item.customization.photoFrame.photo?.fileName ?? "Foto terpilih"}
                              </p>
                            </div>
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rose/50 pt-3">
                        <QuantityStepper
                          size="sm"
                          value={item.quantity}
                          max={item.maxQuantity}
                          onChange={(qty) => cartActions.updateQuantity(item.id, qty)}
                        />
                        <button
                          type="button"
                          onClick={() => cartActions.remove(item.id)}
                          className="text-xs font-medium text-ink-soft underline-offset-4 transition hover:text-brand hover:underline"
                        >
                          Hapus item
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Order Summary */}
              <aside className="rounded-[1.75rem] border border-rose bg-cream p-6 lg:sticky lg:top-24">
                <Eyebrow>Ringkasan Belanja</Eyebrow>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-ink-soft">Subtotal ({summary.itemCount} item)</dt>
                    <dd className="font-mono">{formatRupiah(summary.subtotal)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-ink-soft">Biaya Tambahan (Photo Frame)</dt>
                    <dd className="font-mono">{formatRupiah(summary.addonTotal)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-rose/80 pt-3 text-base font-bold">
                    <dt>Total</dt>
                    <dd className="font-mono text-lg">{formatRupiah(summary.total)}</dd>
                  </div>
                </dl>

                <p className="mt-4 text-[11px] leading-relaxed text-ink-soft">
                  Belum termasuk ongkos kirim. Kamu bisa checkout sebagai tamu tanpa login, atau
                  masuk ke akun untuk menyimpan riwayat pesanan.
                </p>

                <div className="mt-6 space-y-2.5">
                  <ButtonLink href="/checkout" size="lg" arrow="→" className="w-full">
                    Lanjut ke Checkout
                  </ButtonLink>
                  <Suspense fallback={null}>
                    <CartSummaryLoginCta
                      liveAuth={liveAuth}
                      accountDataPromise={accountDataPromise}
                    />
                  </Suspense>
                </div>
              </aside>
            </div>
          )
        ) : null}

        {/* TAB B: MY ORDERS / GUEST LOOKUP (streamed independen di dalam Suspense) */}
        {tab === "orders" ? (
          <Suspense fallback={<OrdersTabSkeleton />}>
            <OrdersTabContent
              liveMode={liveMode}
              liveAuth={liveAuth}
              accountDataPromise={accountDataPromise}
            />
          </Suspense>
        ) : null}
      </div>
    </section>
  );
}
