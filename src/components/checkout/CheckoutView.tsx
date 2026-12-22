"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import type {
  CheckoutFieldErrors,
  CheckoutFormValues,
  CustomerProfile,
  OrderRecord,
  PaymentMethod,
  UploadedPhoto,
} from "@/types";
import { submitCheckoutAction } from "@/app/(storefront)/checkout/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { CheckoutPageSkeleton, SkeletonBlock } from "@/components/ui/Skeletons";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { cartActions } from "@/lib/cart/cart-store";
import { useCart } from "@/lib/cart/use-cart";
import { cn } from "@/lib/cn";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { preparePhoto } from "@/lib/images/prepare-photo";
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
    title: "Transfer Bank",
    detail: "BCA 1234567890 a.n. Bagiee Bags Studio — nominal sesuai total pesanan.",
  },
  qris: {
    title: "Pembayaran QRIS Bagiee Bags",
    detail: "Scan kode QRIS resmi Bagiee Bags dan unggah bukti pembayaran untuk diverifikasi admin.",
  },
  ewallet: {
    title: "E-Wallet",
    detail: "GoPay / OVO / DANA ke 0895-6389-21313 a.n. Bagiee Bags.",
  },
};

const SUBMIT_STEPS = [
  "Memvalidasi item, harga & konfigurasi charm",
  "Mengunggah bukti pembayaran QRIS dengan aman",
  "Menyimpan pesanan & menerbitkan kode pesanan",
] as const;

const NULL_USER_PROMISE: Promise<CustomerProfile | null> = Promise.resolve(null);

function CheckoutAccountBanner({
  liveMode,
  userPromise,
  demoUser,
}: {
  liveMode: boolean;
  userPromise: Promise<CustomerProfile | null>;
  demoUser: CustomerProfile | null;
}) {
  const streamedUser = use(userPromise);
  const currentUser = liveMode ? streamedUser : demoUser;

  if (!currentUser) {
    return (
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
    );
  }

  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose bg-cream px-5 py-4 text-xs">
      <div>
        <p className="font-bold">
          Masuk sebagai {currentUser.fullName} ({currentUser.email})
        </p>
        <p className="mt-0.5 text-ink-soft">
          Pesanan ini akan otomatis terhubung ke riwayat pesanan akunmu.
        </p>
      </div>
    </div>
  );
}

function CheckoutAccountBannerFallback() {
  return (
    <div
      aria-busy="true"
      className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose/70 bg-cream px-5 py-4 text-xs"
    >
      <div className="space-y-1.5">
        <SkeletonBlock className="h-3.5 w-44" />
        <SkeletonBlock className="h-3 w-64" />
      </div>
      <span className="inline-flex items-center gap-2 font-mono text-[10px] text-ink-soft">
        <span
          aria-hidden="true"
          className="size-2.5 rounded-full border-[1.5px] border-brand border-t-transparent animate-spin"
        />
        Memeriksa sesi akun...
      </span>
    </div>
  );
}

/**
 * Overlay proses pembayaran yang jelas & menenangkan agar pembeli tahu pesanan
 * dan bukti QRIS sedang dikirim ke server (tidak terasa stuck).
 */
function CheckoutSubmittingOverlay({
  stepIndex,
  isSlow,
  totalAmount,
}: {
  stepIndex: number;
  isSlow: boolean;
  totalAmount: number;
}) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      aria-labelledby="checkout-processing-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/55 p-4 backdrop-blur-xs"
    >
      <div className="animate-fade-up w-full max-w-md rounded-[2rem] border border-rose bg-cream p-7 shadow-2xl md:p-8">
        {/* Animated Spinner Emblem */}
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-blush-soft">
          <div className="relative flex size-12 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border-[3px] border-rose/60 border-t-brand animate-spin"
            />
            <span aria-hidden="true" className="font-mono text-xs font-bold text-brand">
              BGE
            </span>
          </div>
        </div>

        <div className="mt-5 text-center">
          <p className="eyebrow text-brand">Sedang Mengirim Pesanan</p>
          <h2 id="checkout-processing-title" className="mt-1.5 text-xl font-bold tracking-[-0.03em]">
            Mohon tunggu sebentar ya...
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-ink-soft">
            Pesanan senilai <strong className="font-mono text-ink">{formatRupiah(totalAmount)}</strong>{" "}
            dan bukti pembayaran QRIS kamu sedang dikirim dengan aman ke server kami.
          </p>
        </div>

        {/* Live Step Progress */}
        <ol className="mt-6 space-y-2.5 rounded-2xl border border-rose/70 bg-ivory p-4 text-left text-xs">
          {SUBMIT_STEPS.map((label, idx) => {
            const done = idx < stepIndex;
            const active = idx === stepIndex;
            return (
              <li
                key={label}
                className={cn(
                  "flex items-center gap-3 transition-opacity duration-300",
                  idx > stepIndex ? "opacity-45" : "opacity-100",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold",
                    done
                      ? "bg-ink text-ivory"
                      : active
                        ? "border-2 border-brand/30 bg-blush-soft"
                        : "border border-rose bg-cream text-ink-soft",
                  )}
                >
                  {done ? (
                    "✓"
                  ) : active ? (
                    <span className="size-2.5 rounded-full border-[1.5px] border-brand border-t-transparent animate-spin" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <span className={cn(active ? "font-bold text-ink" : "text-ink-soft")}>
                  {label}
                </span>
              </li>
            );
          })}
        </ol>

        {/* Reassurance Banner */}
        <div className="mt-5 rounded-xl border border-rose/80 bg-blush-soft/75 px-4 py-3 text-center text-[11px] leading-relaxed text-wine">
          <p className="font-bold">Jangan tutup atau refresh halaman ini.</p>
          <p className="mt-0.5 text-ink-soft">
            {isSlow
              ? "Koneksi ke server sedang agak lambat, tapi pesananmu tetap aman diproses. Sebentar lagi selesai!"
              : "Halaman konfirmasi & kode pesanan akan langsung muncul otomatis begitu tersimpan."}
          </p>
        </div>
      </div>
    </div>
  );
}

export function CheckoutView({
  liveMode = false,
  initialUser = null,
  userPromise = NULL_USER_PROMISE,
}: {
  liveMode?: boolean;
  initialUser?: CustomerProfile | null;
  userPromise?: Promise<CustomerProfile | null>;
}) {
  const { items, hydrated: cartHydrated, summary } = useCart();
  const demo = useDemoState();
  const [streamedUser, setStreamedUser] = useState<CustomerProfile | null>(initialUser);
  const [userResolved, setUserResolved] = useState(!liveMode || Boolean(initialUser));

  useEffect(() => {
    if (!liveMode) return;
    let cancelled = false;
    userPromise
      .then((user) => {
        if (!cancelled) {
          setStreamedUser(user);
          setUserResolved(true);
        }
      })
      .catch(() => {
        if (!cancelled) setUserResolved(true);
      });
    return () => {
      cancelled = true;
    };
  }, [liveMode, userPromise]);

  const currentUser = liveMode ? streamedUser : demo.currentUser;
  const userReady = liveMode ? userResolved : demo.hydrated;

  const proofFileRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const [overrides, setOverrides] = useState<Partial<CheckoutFormValues>>({});
  const [errors, setErrors] = useState<CheckoutFieldErrors>({});
  const [paymentProof, setPaymentProof] = useState<UploadedPhoto | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [itemErrors, setItemErrors] = useState<string[]>([]);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStep, setSubmitStep] = useState(0);
  const [submitSlow, setSubmitSlow] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Tampilkan progres tahapan secara halus & peringatan beforeunload selama proses kirim
  useEffect(() => {
    if (!isSubmitting) return;

    const t1 = window.setTimeout(() => setSubmitStep(1), 700);
    const t2 = window.setTimeout(() => setSubmitStep(2), 1900);
    const tSlow = window.setTimeout(() => setSubmitSlow(true), 4200);

    function handleBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(tSlow);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isSubmitting]);

  // Gulir ke atas otomatis saat pesanan berhasil dibuat agar kartu konfirmasi langsung terlihat
  useEffect(() => {
    if (placedOrder) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [placedOrder]);

  // Turunkan default dari profil jika customer login (tidak menimpa ketikan pengguna)
  const form: CheckoutFormValues = useMemo(() => {
    const def =
      userReady && currentUser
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
  }, [currentUser, userReady, overrides]);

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

  async function handleProofChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    setProofError(null);
    setServerError(null);
    const res = await preparePhoto(file, {
      maxBytes: 5 * 1024 * 1024,
      acceptedTypes: ["image/jpeg", "image/png", "image/webp"],
    });
    setUploadingProof(false);
    if (!res.ok) {
      setProofError(res.error);
      return;
    }
    setPaymentProof(res.photo);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;
    setServerError(null);
    setItemErrors([]);

    const clientErrors = validateCheckout(form);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setServerError("Lengkapi seluruh data pemesan terlebih dahulu.");
      return;
    }

    if (!paymentProof) {
      setProofError("Unggah bukti pembayaran QRIS terlebih dahulu.");
      setServerError("Silakan scan QRIS dan unggah bukti pembayaranmu.");
      return;
    }

    submittingRef.current = true;
    setSubmitStep(0);
    setSubmitSlow(false);
    setIsSubmitting(true);

    try {
      const result = await submitCheckoutAction({
        contact: form,
        userId: currentUser?.id ?? null,
        paymentProofFileName: paymentProof.fileName,
        paymentProofDataUrl: paymentProof.previewDataUrl,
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
        setIsSubmitting(false);
        submittingRef.current = false;
        return;
      }

      // Gabungkan preview foto lokal dari cart agar bisa dilihat di Order Detail & Admin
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
      setIsSubmitting(false);
      setPlacedOrder(enrichedOrder);
    } catch {
      setServerError(
        "Koneksi terputus saat mengirim pesanan. Cek koneksi internetmu lalu coba lagi — jika sudah terlanjur membayar, simpan bukti QRIS-mu.",
      );
      setIsSubmitting(false);
      submittingRef.current = false;
    }
  }

  async function handleCopyOrderCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      // Fallback tidak perlu memblokir UI
    }
  }

  if (placedOrder) {
    const instruction = PAYMENT_INSTRUCTIONS[placedOrder.paymentMethod];
    return (
      <section className="bg-ivory px-[5%] py-16">
        <div className="animate-fade-up mx-auto max-w-2xl rounded-[2rem] border border-rose bg-cream p-6 shadow-[0_24px_60px_-35px_rgba(43,32,32,0.3)] md:p-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-full bg-ink text-sm font-bold text-ivory"
            >
              ✓
            </span>
            <Badge tone="ink">{orderStatusLabel[placedOrder.status]}</Badge>
            <Badge tone="blush">Pembayaran: {paymentStatusLabel[placedOrder.paymentStatus]}</Badge>
          </div>

          <h2 className="display mt-5 text-[clamp(34px,4vw,50px)]">
            Pesanan berhasil dibuat, <em>bukti bayar diterima.</em>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Tenang, pesanan &amp; bukti pembayaran QRIS kamu sudah{" "}
            <strong className="text-ink">tersimpan aman di sistem kami</strong>. Simpan kode pesanan
            di bawah ini untuk melacak status pesananmu kapan saja. Admin akan memverifikasi
            pembayaran dan menghubungimu via WhatsApp saat charm siap diambil.
          </p>

          <div className="mt-6 rounded-2xl border border-ink bg-ivory p-5">
            <p className="eyebrow mb-1 text-ink-soft">Kode Pesanan</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-2xl font-bold tracking-tight text-brand">
                  {placedOrder.code}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-ink-soft">
                  {formatDateTime(placedOrder.createdAt)}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleCopyOrderCode(placedOrder.code)}
              >
                {copiedCode ? "✓ Tersalin!" : "Salin Kode"}
              </Button>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-rose/80 bg-ivory p-5 text-xs leading-relaxed">
            <Eyebrow className="mb-1.5">{instruction.title}</Eyebrow>
            <p className="font-medium text-ink">{instruction.detail}</p>
            <p className="mt-2 font-mono text-sm font-bold">
              Total: {formatRupiah(placedOrder.total)}
            </p>
            {placedOrder.paymentProofName ? (
              <p className="mt-2 text-[11px] text-wine">
                ✓ Bukti bayar terunggah: <strong>{placedOrder.paymentProofName}</strong> (Menunggu
                Verifikasi Admin)
              </p>
            ) : null}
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
    return <CheckoutPageSkeleton />;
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
      "w-full rounded-xl border bg-ivory px-4 py-3 text-xs focus:border-ink focus:outline-none disabled:opacity-60",
      hasErr ? "border-brand" : "border-rose",
    );

  return (
    <>
      {isSubmitting ? (
        <CheckoutSubmittingOverlay
          stepIndex={submitStep}
          isSlow={submitSlow}
          totalAmount={summary.total}
        />
      ) : null}

      <section className="bg-ivory px-[5%] pb-24 pt-10">
        <div className="mx-auto max-w-6xl">
          {/* Guest vs Account Bar (streamed non-blocking) */}
          <Suspense fallback={<CheckoutAccountBannerFallback />}>
            <CheckoutAccountBanner
              liveMode={liveMode}
              userPromise={userPromise}
              demoUser={demo.currentUser}
            />
          </Suspense>

          <form
            onSubmit={handleSubmit}
            aria-busy={isSubmitting}
            className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-start"
          >
            {/* Left: Contact & QRIS Payment Form */}
            <fieldset disabled={isSubmitting} className="space-y-8">
              <div className="rounded-[1.75rem] border border-rose/80 bg-cream p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Eyebrow className="mb-0">1. Informasi Pemesan &amp; Pengambilan</Eyebrow>
                  <Badge tone="blush">Self-Pickup</Badge>
                </div>
                <p className="mt-2 text-xs text-ink-soft">
                  Pesanan diambil langsung (tidak dikirim). Admin akan mengabari jadwal pengambilan
                  melalui WhatsApp setelah charm selesai dibuat.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="recipientName" className="mb-1.5 block text-xs font-bold">
                      Nama Pemesan <span className="text-brand">*</span>
                    </label>
                    <input
                      id="recipientName"
                      type="text"
                      value={form.recipientName}
                      onChange={(e) => setField("recipientName", e.target.value)}
                      placeholder="Nama lengkap pemesan"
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
                    {errors.email ? (
                      <p className="mt-1 text-[11px] text-brand">{errors.email}</p>
                    ) : null}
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

                  {/* Alamat lengkap di-hide karena pesanan diambil langsung oleh pembeli */}
                  <div className="hidden sm:col-span-2" aria-hidden="true">
                    <label htmlFor="address" className="mb-1.5 block text-xs font-bold">
                      Alamat Lengkap
                    </label>
                    <textarea
                      id="address"
                      rows={3}
                      value={form.address}
                      onChange={(e) => setField("address", e.target.value)}
                      placeholder="Nama jalan, nomor rumah/kos, RT/RW, patokan"
                      className={inputClass(Boolean(errors.address))}
                    />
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
                    {errors.notes ? (
                      <p className="mt-1 text-[11px] text-brand">{errors.notes}</p>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Payment Method: QRIS Only + Upload Bukti Bayar */}
              <div className="rounded-[1.75rem] border border-rose/80 bg-cream p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Eyebrow className="mb-0">2. Metode Pembayaran — QRIS</Eyebrow>
                  <Badge tone="ink">QRIS Resmi</Badge>
                </div>
                <p className="mt-2 text-xs text-ink-soft">
                  Scan kode QRIS di bawah ini menggunakan aplikasi mobile banking atau e-wallet, lalu
                  unggah screenshot bukti pembayarannya sebelum menekan Buat Pesanan.
                </p>

                <div className="mt-4" role="radiogroup" aria-label="Metode pembayaran">
                  {PAYMENT_METHODS.map((method) => (
                    <div
                      key={method.value}
                      role="radio"
                      aria-checked={form.paymentMethod === method.value}
                      className="rounded-2xl border border-ink bg-blush-soft/70 p-4 ring-1 ring-ink"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold">{method.label}</p>
                        <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[10px] text-ivory">
                          Dipilih
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-soft">{method.description}</p>
                    </div>
                  ))}
                </div>

                {/* QRIS Image & Payment Proof Upload */}
                <div className="mt-5 grid gap-6 rounded-2xl border border-rose bg-ivory p-5 md:grid-cols-[240px_1fr] md:items-center">
                  <div className="mx-auto w-full max-w-[240px] overflow-hidden rounded-2xl border border-rose bg-white p-3 text-center shadow-xs">
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl">
                      <Image
                        src="/assets/images/QRIS.png"
                        alt="Kode QRIS Bagiee Bags"
                        fill
                        sizes="240px"
                        className="object-contain"
                      />
                    </div>
                    <p className="mt-2 font-mono text-[10px] font-bold text-ink">
                      Total: {formatRupiah(summary.total)}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-bold">
                        Unggah Bukti Pembayaran <span className="text-brand">*</span>
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
                        Format JPG, PNG, atau WEBP (maks. 5 MB). Pastikan nominal{" "}
                        <strong>{formatRupiah(summary.total)}</strong> terlihat jelas pada bukti
                        transfer/QRIS.
                      </p>
                    </div>

                    <input
                      ref={proofFileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleProofChange}
                      className="sr-only"
                    />

                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        type="button"
                        variant={paymentProof ? "outline" : "brand"}
                        size="sm"
                        disabled={uploadingProof || isSubmitting}
                        onClick={() => proofFileRef.current?.click()}
                      >
                        {uploadingProof
                          ? "Memproses gambar..."
                          : paymentProof
                            ? "Ganti Bukti Pembayaran"
                            : "Pilih Bukti Pembayaran"}
                      </Button>
                      {paymentProof ? (
                        <span className="text-[11px] font-medium text-wine">
                          ✓ {paymentProof.fileName}
                        </span>
                      ) : null}
                    </div>

                    {paymentProof ? (
                      <div className="flex items-center gap-3 rounded-xl border border-rose/80 bg-cream p-2.5">
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-rose bg-white">
                          <Image
                            src={paymentProof.previewDataUrl}
                            alt="Preview bukti pembayaran"
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 text-[11px]">
                          <p className="truncate font-bold text-ink">{paymentProof.fileName}</p>
                          <p className="text-ink-soft">Siap dikirim bersama pesanan</p>
                        </div>
                      </div>
                    ) : null}

                    {proofError ? <p className="text-[11px] text-brand">{proofError}</p> : null}
                  </div>
                </div>
                {errors.paymentMethod ? (
                  <p className="mt-2 text-[11px] text-brand">{errors.paymentMethod}</p>
                ) : null}
              </div>
            </fieldset>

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
                disabled={isSubmitting}
                arrow={isSubmitting ? undefined : "→"}
                className="mt-6 w-full"
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-4 rounded-full border-2 border-white/40 border-t-white animate-spin"
                    />
                    Mengirim pesanan...
                  </span>
                ) : (
                  "Buat Pesanan"
                )}
              </Button>

              <p className="mt-3 text-center text-[10px] leading-relaxed text-ink-soft">
                Harga dan konfigurasi divalidasi ulang di server sebelum kode pesanan diterbitkan.
                {form.paymentMethod ? ` (${paymentMethodLabel[form.paymentMethod]})` : ""}
              </p>
            </aside>
          </form>
        </div>
      </section>
    </>
  );
}
