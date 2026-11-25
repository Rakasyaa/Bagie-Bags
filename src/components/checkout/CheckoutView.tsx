"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import type {
  CheckoutFieldErrors,
  CheckoutFormValues,
  OrderRecord,
  PaymentMethod,
} from "@/types";
import { submitCheckoutAction } from "@/app/(storefront)/checkout/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { cartActions } from "@/lib/cart/cart-store";
import { useCart } from "@/lib/cart/use-cart";
import { cn } from "@/lib/cn";
import { INDONESIAN_PROVINCES } from "@/lib/data/provinces";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from "@/lib/orders/labels";
import { demoActions } from "@/lib/store/demo-store";
import { useDemoState } from "@/lib/store/use-demo-state";
import {
  EMPTY_CHECKOUT_FORM,
  PAYMENT_METHODS,
  validateCheckout,
} from "@/lib/validation/checkout";

const PAYMENT_INSTRUCTIONS: Record<PaymentMethod, { title: string; detail: string }> = {
  bank_transfer: {
    title: "Transfer Bank (Simulasi)",
    detail: "BCA 1234567890 a.n. Bagiee Bags Studio — nominal sesuai total pesanan.",
  },
  qris: {
    title: "QRIS Bagiee Bags (Simulasi)",
    detail: "Scan kode QRIS resmi yang dikirim admin atau melalui payment gateway saat aktif.",
  },
  ewallet: {
    title: "E-Wallet (Simulasi)",
    detail: "GoPay / OVO / DANA ke 0895-6389-21313 a.n. Bagiee Bags.",
  },
};

export function CheckoutView() {
  const { items, hydrated: cartHydrated, summary } = useCart();
  const { currentUser, hydrated: demoHydrated } = useDemoState();

  const [overrides, setOverrides] = useState<Partial<CheckoutFormValues>>({});
  const [errors, setErrors] = useState<CheckoutFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [itemErrors, setItemErrors] = useState<string[]>([]);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [isPending, startTransition] = useTransition();

  // Turunkan default dari profil & alamat utama jika customer login (tanpa useEffect)
  const form: CheckoutFormValues = useMemo(() => {
    const def =
      demoHydrated && currentUser
        ? (currentUser.addresses.find((a) => a.isDefault) ?? currentUser.addresses[0])
        : undefined;
    const base: CheckoutFormValues = {
      ...EMPTY_CHECKOUT_FORM,
      recipientName: def?.recipientName || currentUser?.fullName || "",
      email: currentUser?.email || "",
      whatsapp: def?.whatsapp || currentUser?.whatsapp || "",
      address: def?.address || "",
      district: def?.district || "",
      city: def?.city || "",
      province: def?.province || "",
      postalCode: def?.postalCode || "",
    };
    return { ...base, ...overrides };
  }, [currentUser, demoHydrated, overrides]);

  function setField<K extends keyof CheckoutFormValues>(key: K, value: CheckoutFormValues[K]) {
    setOverrides((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setServerError(null);
  }

  function applySavedAddress(addressId: string) {
    const addr = currentUser?.addresses.find((a) => a.id === addressId);
    if (!addr) return;
    setOverrides((prev) => ({
      ...prev,
      recipientName: addr.recipientName,
      whatsapp: addr.whatsapp,
      address: addr.address,
      district: addr.district,
      city: addr.city,
      province: addr.province,
      postalCode: addr.postalCode,
    }));
    setErrors({});
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    setItemErrors([]);

    const clientErrors = validateCheckout(form);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setServerError("Lengkapi seluruh data pengiriman dan pilih metode pembayaran.");
      return;
    }

    startTransition(async () => {
      const result = await submitCheckoutAction({
        contact: form,
        userId: currentUser?.id ?? null,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          colors: item.customization.colors.map((c) => ({ slot: c.slot, optionId: c.optionId })),
          photoFrame: item.customization.photoFrame.selected,
          photoFileName: item.customization.photoFrame.photo?.fileName ?? null,
          photoDataUrl: item.customization.photoFrame.photo?.previewDataUrl ?? null,
        })),
      });

      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        if (result.itemErrors) setItemErrors(result.itemErrors);
        setServerError(result.message);
        return;
      }

      // Gabungkan preview foto lokal dari cart agar bisa dilihat di Order Detail & Admin (UI preview)
      const enrichedOrder: OrderRecord = {
        ...result.order,
        items: result.order.items.map((snap, idx) => ({
          ...snap,
          photoPreviewUrl: items[idx]?.customization.photoFrame.photo?.previewDataUrl ?? null,
        })),
      };

      if (!result.order.persisted) {
        demoActions.recordOrder(enrichedOrder);
      }
      cartActions.clear();
      setPlacedOrder(enrichedOrder);
    });
  }

  if (placedOrder) {
    const instruction = PAYMENT_INSTRUCTIONS[placedOrder.paymentMethod];
    return (
      <section className="bg-ivory px-[5%] py-16">
        <div className="mx-auto max-w-2xl rounded-[2rem] border border-rose bg-cream p-6 md:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="ink">{orderStatusLabel[placedOrder.status]}</Badge>
            <Badge tone="muted">Pembayaran: {paymentStatusLabel[placedOrder.paymentStatus]}</Badge>
          </div>

          <h2 className="display mt-4 text-[clamp(34px,4vw,50px)]">
            Pesanan dibuat, <em>menunggu pembayaran.</em>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Simpan kode pesanan di bawah ini untuk melacak status pesananmu kapan saja. Pembayaran{" "}
            <strong>belum dianggap lunas</strong> sebelum terverifikasi.
          </p>

          <div className="mt-6 rounded-2xl border border-ink bg-ivory p-5">
            <p className="eyebrow mb-1 text-ink-soft">Kode Pesanan</p>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <p className="font-mono text-2xl font-bold tracking-tight text-brand">
                {placedOrder.code}
              </p>
              <p className="font-mono text-xs text-ink-soft">
                {formatDateTime(placedOrder.createdAt)}
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-rose/80 bg-ivory p-5 text-xs leading-relaxed">
            <Eyebrow className="mb-1.5">{instruction.title}</Eyebrow>
            <p className="font-medium text-ink">{instruction.detail}</p>
            <p className="mt-2 font-mono text-sm font-bold">
              Total: {formatRupiah(placedOrder.total)}
            </p>
            <p className="mt-3 text-[11px] text-ink-soft">
              Metode pembayaran saat ini berjalan dalam mode <strong>simulasi UI</strong> dan siap
              dihubungkan ke payment gateway / verifikasi manual di Supabase pada Phase 5. Kamu dapat
              mengunggah bukti bayar preview lewat halaman Pesanan.
            </p>
          </div>

          <div className="mt-5 rounded-2xl bg-blush-soft px-4 py-3 text-[11px] leading-relaxed text-wine">
            {placedOrder.persisted ? (
              <>
                <strong>Status Penyimpanan:</strong> Pesanan ini sudah tersimpan permanen di
                database Supabase dan langsung muncul di Admin Dashboard!
              </>
            ) : (
              <>
                <strong>Status Penyimpanan:</strong> Supabase belum dikonfigurasi, sehingga pesanan
                ini hanya tercatat sementara di sesi preview lokal.
              </>
            )}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/cart?tab=orders" arrow="→">
              Lihat / Lacak Pesanan
            </ButtonLink>
            <ButtonLink href="/products" variant="outline">
              Belanja Lagi
            </ButtonLink>
          </div>
        </div>
      </section>
    );
  }

  if (!cartHydrated) {
    return (
      <div className="py-24 text-center font-mono text-xs text-ink-soft">
        Menyiapkan halaman checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="Belum ada produk untuk di-checkout."
        description="Tambahkan bag charm favoritmu ke keranjang terlebih dahulu."
        action={
          <ButtonLink href="/products" arrow="→">
            Lihat Produk
          </ButtonLink>
        }
      />
    );
  }

  const inputClass = (hasErr?: boolean) =>
    cn(
      "w-full rounded-xl border bg-ivory px-4 py-3 text-xs focus:border-ink focus:outline-none",
      hasErr ? "border-brand" : "border-rose",
    );

  return (
    <section className="bg-ivory px-[5%] pb-24 pt-10">
      <div className="mx-auto max-w-6xl">
        {/* Guest vs Account Bar */}
        {!currentUser ? (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose bg-blush-soft/70 px-5 py-4 text-xs">
            <div>
              <p className="font-bold">Checkout sebagai Guest (Tamu)</p>
              <p className="mt-0.5 text-ink-soft">
                Kamu tetap bisa menyelesaikan pesanan tanpa akun. Kode pesanan akan diberikan untuk
                pelacakan.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="/account?next=/checkout" variant="outline" size="sm">
                Login
              </ButtonLink>
              <ButtonLink href="/account?mode=register&next=/checkout" size="sm">
                Daftar Akun
              </ButtonLink>
            </div>
          </div>
        ) : (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose bg-cream px-5 py-4 text-xs">
            <div>
              <p className="font-bold">
                Masuk sebagai {currentUser.fullName} ({currentUser.email})
              </p>
              <p className="mt-0.5 text-ink-soft">
                Pesanan ini akan otomatis terhubung ke riwayat pesanan akunmu.
              </p>
            </div>
            {currentUser.addresses.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] text-ink-soft">ALAMAT TERSIMPAN:</span>
                {currentUser.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr.id)}
                    className="rounded-full border border-rose bg-ivory px-3 py-1 font-medium transition hover:border-ink hover:bg-blush-soft"
                  >
                    {addr.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-start">
          {/* Left: Shipping & Payment Form */}
          <div className="space-y-8">
            <div className="rounded-[1.75rem] border border-rose/80 bg-cream p-6 md:p-8">
              <Eyebrow>1. Informasi Penerima &amp; Pengiriman</Eyebrow>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="recipientName" className="mb-1.5 block text-xs font-bold">
                    Nama Penerima <span className="text-brand">*</span>
                  </label>
                  <input
                    id="recipientName"
                    type="text"
                    value={form.recipientName}
                    onChange={(e) => setField("recipientName", e.target.value)}
                    placeholder="Nama lengkap penerima"
                    className={inputClass(Boolean(errors.recipientName))}
                  />
                  {errors.recipientName ? (
                    <p className="mt-1 text-[11px] text-brand">{errors.recipientName}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="email" className="mb-1.5 block text-xs font-bold">
                    Email <span className="text-brand">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                    placeholder="nama@email.com"
                    className={inputClass(Boolean(errors.email))}
                  />
                  {errors.email ? <p className="mt-1 text-[11px] text-brand">{errors.email}</p> : null}
                </div>

                <div>
                  <label htmlFor="whatsapp" className="mb-1.5 block text-xs font-bold">
                    Nomor WhatsApp <span className="text-brand">*</span>
                  </label>
                  <input
                    id="whatsapp"
                    type="tel"
                    value={form.whatsapp}
                    onChange={(e) => setField("whatsapp", e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className={inputClass(Boolean(errors.whatsapp))}
                  />
                  {errors.whatsapp ? (
                    <p className="mt-1 text-[11px] text-brand">{errors.whatsapp}</p>
                  ) : null}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="address" className="mb-1.5 block text-xs font-bold">
                    Alamat Lengkap <span className="text-brand">*</span>
                  </label>
                  <textarea
                    id="address"
                    rows={3}
                    value={form.address}
                    onChange={(e) => setField("address", e.target.value)}
                    placeholder="Nama jalan, nomor rumah/kos, RT/RW, patokan"
                    className={inputClass(Boolean(errors.address))}
                  />
                  {errors.address ? (
                    <p className="mt-1 text-[11px] text-brand">{errors.address}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="district" className="mb-1.5 block text-xs font-bold">
                    Kecamatan <span className="text-brand">*</span>
                  </label>
                  <input
                    id="district"
                    type="text"
                    value={form.district}
                    onChange={(e) => setField("district", e.target.value)}
                    placeholder="Kecamatan"
                    className={inputClass(Boolean(errors.district))}
                  />
                  {errors.district ? (
                    <p className="mt-1 text-[11px] text-brand">{errors.district}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="city" className="mb-1.5 block text-xs font-bold">
                    Kota / Kabupaten <span className="text-brand">*</span>
                  </label>
                  <input
                    id="city"
                    type="text"
                    value={form.city}
                    onChange={(e) => setField("city", e.target.value)}
                    placeholder="Kota / Kabupaten"
                    className={inputClass(Boolean(errors.city))}
                  />
                  {errors.city ? <p className="mt-1 text-[11px] text-brand">{errors.city}</p> : null}
                </div>

                <div>
                  <label htmlFor="province" className="mb-1.5 block text-xs font-bold">
                    Provinsi <span className="text-brand">*</span>
                  </label>
                  <select
                    id="province"
                    value={form.province}
                    onChange={(e) => setField("province", e.target.value)}
                    className={inputClass(Boolean(errors.province))}
                  >
                    <option value="">Pilih Provinsi</option>
                    {INDONESIAN_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                  {errors.province ? (
                    <p className="mt-1 text-[11px] text-brand">{errors.province}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="postalCode" className="mb-1.5 block text-xs font-bold">
                    Kode Pos <span className="text-brand">*</span>
                  </label>
                  <input
                    id="postalCode"
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    value={form.postalCode}
                    onChange={(e) => setField("postalCode", e.target.value.replace(/\D/g, ""))}
                    placeholder="5 digit kode pos"
                    className={inputClass(Boolean(errors.postalCode))}
                  />
                  {errors.postalCode ? (
                    <p className="mt-1 text-[11px] text-brand">{errors.postalCode}</p>
                  ) : null}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="notes" className="mb-1.5 block text-xs font-bold">
                    Catatan Pesanan <span className="font-normal text-ink-soft">(opsional)</span>
                  </label>
                  <textarea
                    id="notes"
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setField("notes", e.target.value)}
                    placeholder="Contoh: bungkus sebagai kado, request kartu ucapan, dll."
                    className={inputClass(Boolean(errors.notes))}
                  />
                  {errors.notes ? <p className="mt-1 text-[11px] text-brand">{errors.notes}</p> : null}
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="rounded-[1.75rem] border border-rose/80 bg-cream p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Eyebrow className="mb-0">2. Metode Pembayaran</Eyebrow>
                <Badge tone="blush">Simulasi UI</Badge>
              </div>
              <p className="mt-2 text-xs text-ink-soft">
                Struktur siap diintegrasikan dengan payment gateway. Setelah membuat pesanan, status
                otomatis berada di <strong>Menunggu Pembayaran</strong>.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Metode pembayaran">
                {PAYMENT_METHODS.map((method) => {
                  const active = form.paymentMethod === method.value;
                  return (
                    <button
                      key={method.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setField("paymentMethod", method.value)}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition",
                        active
                          ? "border-ink bg-blush-soft ring-1 ring-ink"
                          : "border-rose bg-ivory hover:border-ink/50",
                      )}
                    >
                      <p className="text-xs font-bold">{method.label}</p>
                      <p className="mt-1 text-[11px] text-ink-soft">{method.description}</p>
                    </button>
                  );
                })}
              </div>
              {errors.paymentMethod ? (
                <p className="mt-2 text-[11px] text-brand">{errors.paymentMethod}</p>
              ) : null}
            </div>
          </div>

          {/* Right: Order Summary */}
          <aside className="rounded-[1.75rem] border border-rose bg-cream p-6 lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <Eyebrow className="mb-0">Ringkasan Pesanan</Eyebrow>
              <Link href="/cart" className="text-[11px] font-bold underline underline-offset-4">
                Ubah keranjang
              </Link>
            </div>

            <div className="mt-4 divide-y divide-rose/50">
              {items.map((item) => (
                <div key={item.id} className="flex gap-3 py-3.5">
                  {item.customization.photoFrame.photo ? (
                    <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg border border-rose bg-blush">
                      <Image
                        src={item.customization.photoFrame.photo.previewDataUrl}
                        alt={item.name}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="flex justify-between gap-2">
                      <p className="font-bold">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="shrink-0 font-mono">
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </p>
                    </div>
                    {item.customization.colors.length > 0 ? (
                      <p className="mt-1 text-[11px] text-ink-soft">
                        {item.customization.colors.map((c) => `${c.slot}: ${c.name}`).join(" · ")}
                      </p>
                    ) : null}
                    {item.customization.photoFrame.selected ? (
                      <p className="mt-0.5 text-[11px] text-wine">
                        + Photo Frame ({item.customization.photoFrame.photo?.fileName ?? "foto"})
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <dl className="mt-4 space-y-2 border-t border-rose/80 pt-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal Produk</dt>
                <dd className="font-mono">{formatRupiah(summary.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">Biaya Tambahan</dt>
                <dd className="font-mono">{formatRupiah(summary.addonTotal)}</dd>
              </div>
              <div className="flex justify-between border-t border-rose/60 pt-2.5 text-sm font-bold">
                <dt>Total Pembayaran</dt>
                <dd className="font-mono text-lg">{formatRupiah(summary.total)}</dd>
              </div>
            </dl>

            {serverError ? (
              <div role="alert" className="mt-4 rounded-xl bg-brand/5 px-3.5 py-2.5 text-xs text-brand">
                <p className="font-bold">{serverError}</p>
                {itemErrors.length > 0 ? (
                  <ul className="mt-1 list-disc pl-4">
                    {itemErrors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <Button
              type="submit"
              variant="brand"
              size="lg"
              disabled={isPending}
              arrow="→"
              className="mt-6 w-full"
            >
              {isPending ? "Memvalidasi pesanan..." : "Buat Pesanan"}
            </Button>

            <p className="mt-3 text-center text-[10px] leading-relaxed text-ink-soft">
              Harga dan konfigurasi divalidasi ulang di server sebelum kode pesanan diterbitkan.
              {form.paymentMethod ? ` (${paymentMethodLabel[form.paymentMethod]})` : ""}
            </p>
          </aside>
        </form>
      </div>
    </section>
  );
}
