import { cn } from "@/lib/cn";

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-xl bg-[linear-gradient(110deg,var(--color-blush-soft)_25%,var(--color-cream)_50%,var(--color-blush-soft)_75%)] bg-[length:200%_100%] animate-shimmer",
        className,
      )}
    />
  );
}

/** Pill status halus yang menandakan data server sedang disiapkan. */
export function LoadingStatusPill({ label = "Menyiapkan data terbaru..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-full border border-rose/80 bg-cream px-3.5 py-1.5 font-mono text-[10px] tracking-[0.06em] text-ink-soft"
    >
      <span
        aria-hidden="true"
        className="size-2.5 rounded-full border-[1.5px] border-brand border-t-transparent animate-spin"
      />
      <span>{label}</span>
    </div>
  );
}

/** Skeleton untuk section "Find your charm" di homepage. */
export function HomeProductPreviewSkeleton() {
  return (
    <section
      id="koleksi"
      aria-busy="true"
      aria-label="Memuat koleksi unggulan"
      className="scroll-mt-20 bg-ivory px-[6%] py-20 md:px-[8%] md:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <SkeletonBlock className="h-3 w-28 rounded-full" />
            <SkeletonBlock className="h-12 w-64 md:h-16 md:w-80" />
          </div>
          <LoadingStatusPill label="Memuat koleksi charm..." />
        </div>

        <div className="mt-16 space-y-20 md:mt-24 md:space-y-28">
          {[0, 1].map((idx) => {
            const reversed = idx % 2 === 1;
            return (
              <div
                key={idx}
                className="grid items-center gap-8 md:grid-cols-2 md:gap-16 lg:gap-24"
              >
                <div className={cn("relative", reversed && "md:order-2")}>
                  <div className="aspect-[4/5] w-full overflow-hidden rounded-[1.75rem] border border-rose/60 bg-cream p-3">
                    <SkeletonBlock className="h-full w-full rounded-[1.25rem]" />
                  </div>
                </div>
                <div className={cn("space-y-4 md:px-2", reversed && "md:order-1")}>
                  <SkeletonBlock className="h-3 w-16 rounded-full" />
                  <SkeletonBlock className="h-3 w-24 rounded-full" />
                  <SkeletonBlock className="h-12 w-56" />
                  <div className="space-y-2 pt-2">
                    <SkeletonBlock className="h-4 w-full max-w-md" />
                    <SkeletonBlock className="h-4 w-5/6 max-w-md" />
                    <SkeletonBlock className="h-4 w-2/3 max-w-md" />
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <SkeletonBlock className="h-7 w-28 rounded-full" />
                    <SkeletonBlock className="h-7 w-36 rounded-full" />
                  </div>
                  <div className="flex items-center gap-5 pt-4">
                    <SkeletonBlock className="h-7 w-28" />
                    <SkeletonBlock className="h-4 w-24 rounded-full" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Skeleton untuk banner promo homepage. */
export function HomePromoBannerSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Memuat promo"
      className="flex min-h-[360px] items-end justify-between gap-8 bg-blush px-[8%] py-16 md:min-h-[410px] md:px-[10%] md:py-[72px]"
    >
      <div className="w-full max-w-lg space-y-4">
        <SkeletonBlock className="h-3 w-24 rounded-full" />
        <SkeletonBlock className="h-14 w-72 md:h-20 md:w-96" />
        <SkeletonBlock className="h-12 w-44 rounded-full" />
      </div>
    </section>
  );
}

/** Skeleton untuk katalog produk di `/products`. */
export function ProductCatalogSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Memuat katalog produk"
      className="bg-ivory px-[5%] pb-24 pt-10 md:pt-12"
    >
      {/* Filter & Search bar */}
      <div className="flex flex-col gap-4 border-b border-rose/80 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SkeletonBlock className="h-9 w-20 rounded-full" />
          <SkeletonBlock className="h-9 w-28 rounded-full" />
          <SkeletonBlock className="h-9 w-24 rounded-full" />
          <SkeletonBlock className="h-9 w-32 rounded-full" />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SkeletonBlock className="h-10 w-full rounded-full sm:w-64" />
          <SkeletonBlock className="h-10 w-36 rounded-full" />
        </div>
      </div>

      {/* Secondary bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <SkeletonBlock className="h-7 w-28 rounded-full" />
          <SkeletonBlock className="h-7 w-24 rounded-full" />
          <SkeletonBlock className="h-7 w-24 rounded-full" />
        </div>
        <LoadingStatusPill label="Memuat katalog charm..." />
      </div>

      {/* 4-column product grid */}
      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-3.5">
            <SkeletonBlock className="aspect-[4/5] w-full rounded-2xl" />
            <div className="flex items-start justify-between gap-3 px-0.5">
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBlock className="h-4 w-3/4" />
                <SkeletonBlock className="h-3 w-1/2 rounded-full" />
              </div>
              <SkeletonBlock className="h-4 w-16 shrink-0" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Skeleton untuk halaman detail produk `/products/[slug]`. */
export function ProductDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat detail produk"
      className="mx-auto max-w-6xl px-[5%] pb-24 pt-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SkeletonBlock className="h-4 w-36 rounded-full" />
        <LoadingStatusPill label="Memuat detail & pilihan warna..." />
      </div>

      <div className="mt-7 grid gap-10 lg:grid-cols-[1.08fr_1fr] lg:gap-16">
        {/* Left: Product gallery */}
        <div className="space-y-4">
          <SkeletonBlock className="aspect-[4/5] w-full rounded-[1.75rem]" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBlock key={i} className="aspect-square w-full rounded-xl" />
            ))}
          </div>
        </div>

        {/* Right: Info & configurator */}
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <SkeletonBlock className="h-6 w-28 rounded-full" />
              <SkeletonBlock className="h-6 w-20 rounded-full" />
            </div>
            <SkeletonBlock className="h-12 w-3/4" />
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="mt-2 h-8 w-36" />
            <div className="space-y-2 pt-3">
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-11/12" />
              <SkeletonBlock className="h-4 w-3/4" />
            </div>
          </div>

          <div className="space-y-4 border-t border-rose/80 pt-6">
            <SkeletonBlock className="h-3 w-36 rounded-full" />
            {[0, 1].map((slot) => (
              <div
                key={slot}
                className="rounded-2xl border border-rose/60 bg-ivory p-4 space-y-3"
              >
                <SkeletonBlock className="h-4 w-32" />
                <div className="flex flex-wrap gap-2.5">
                  {Array.from({ length: 6 }).map((_, c) => (
                    <SkeletonBlock key={c} className="size-9 rounded-full" />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-3 border-t border-rose/80 pt-6 sm:grid-cols-2">
            <SkeletonBlock className="h-13 w-full rounded-full" />
            <SkeletonBlock className="h-13 w-full rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Skeleton untuk isi halaman keranjang `/cart`. */
export function CartPageSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Memuat keranjang dan pesanan"
      className="bg-ivory px-[5%] pb-24 pt-10"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-rose/80 pb-4">
          <div className="flex gap-2">
            <SkeletonBlock className="h-10 w-40 rounded-full" />
            <SkeletonBlock className="h-10 w-36 rounded-full" />
          </div>
          <LoadingStatusPill label="Menyiapkan keranjang & pesanan..." />
        </div>

        <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-start">
          <div className="space-y-4">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="flex flex-col gap-4 rounded-[1.5rem] border border-rose/70 bg-cream p-5 sm:flex-row"
              >
                <SkeletonBlock className="aspect-[4/5] w-28 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-3">
                  <div className="flex justify-between gap-4">
                    <SkeletonBlock className="h-5 w-40" />
                    <SkeletonBlock className="h-5 w-24" />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <SkeletonBlock className="h-6 w-24 rounded-full" />
                    <SkeletonBlock className="h-6 w-24 rounded-full" />
                  </div>
                  <SkeletonBlock className="h-9 w-28 rounded-full" />
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-[1.75rem] border border-rose/70 bg-cream p-6 space-y-4">
            <SkeletonBlock className="h-3 w-32 rounded-full" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-6 w-full" />
            <SkeletonBlock className="mt-4 h-12 w-full rounded-full" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Skeleton khusus tab My Orders saat data pesanan sedang dimuat dari server. */
export function OrdersTabSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat riwayat pesanan" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-32 rounded-full" />
          <SkeletonBlock className="h-4 w-64" />
        </div>
        <LoadingStatusPill label="Mengambil status pesanan..." />
      </div>

      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-7 w-24 rounded-full" />
        ))}
      </div>

      <div className="space-y-4">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="rounded-[1.5rem] border border-rose/70 bg-cream p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose/40 pb-4">
              <div className="space-y-2">
                <SkeletonBlock className="h-4 w-36" />
                <SkeletonBlock className="h-3 w-28 rounded-full" />
              </div>
              <div className="flex gap-2">
                <SkeletonBlock className="h-6 w-24 rounded-full" />
                <SkeletonBlock className="h-6 w-28 rounded-full" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-4">
              <SkeletonBlock className="h-4 w-52" />
              <SkeletonBlock className="h-9 w-28 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Skeleton untuk halaman checkout `/checkout`. */
export function CheckoutPageSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Memuat halaman checkout"
      className="bg-ivory px-[5%] pb-24 pt-10"
    >
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose/70 bg-cream px-5 py-4">
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-48" />
            <SkeletonBlock className="h-3 w-72" />
          </div>
          <LoadingStatusPill label="Menyiapkan checkout..." />
        </div>

        <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-start">
          <div className="space-y-8">
            <div className="rounded-[1.75rem] border border-rose/70 bg-cream p-6 md:p-8 space-y-4">
              <SkeletonBlock className="h-4 w-52 rounded-full" />
              <div className="grid gap-4 sm:grid-cols-2">
                <SkeletonBlock className="h-11 w-full sm:col-span-2" />
                <SkeletonBlock className="h-11 w-full" />
                <SkeletonBlock className="h-11 w-full" />
                <SkeletonBlock className="h-20 w-full sm:col-span-2" />
              </div>
            </div>
            <div className="rounded-[1.75rem] border border-rose/70 bg-cream p-6 md:p-8 space-y-4">
              <SkeletonBlock className="h-4 w-48 rounded-full" />
              <SkeletonBlock className="h-44 w-full rounded-2xl" />
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-rose/70 bg-cream p-6 space-y-4">
            <SkeletonBlock className="h-4 w-36 rounded-full" />
            <SkeletonBlock className="h-16 w-full" />
            <SkeletonBlock className="h-16 w-full" />
            <SkeletonBlock className="h-12 w-full rounded-full" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Skeleton untuk halaman akun `/account`. */
export function AccountPageSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Memuat halaman akun"
      className="bg-ivory px-[5%] pb-24 pt-10"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex justify-end">
          <LoadingStatusPill label="Memeriksa sesi akun..." />
        </div>
        <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:items-start">
          <div className="rounded-[1.75rem] border border-rose/70 bg-cream p-5 space-y-4">
            <div className="flex items-center gap-3 border-b border-rose/50 pb-4">
              <SkeletonBlock className="size-12 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <SkeletonBlock className="h-4 w-28" />
                <SkeletonBlock className="h-3 w-20 rounded-full" />
              </div>
            </div>
            <div className="space-y-2">
              <SkeletonBlock className="h-10 w-full rounded-xl" />
              <SkeletonBlock className="h-10 w-full rounded-xl" />
              <SkeletonBlock className="h-10 w-full rounded-xl" />
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-rose/70 bg-cream p-6 md:p-8 space-y-6">
            <div className="space-y-2 border-b border-rose/50 pb-5">
              <SkeletonBlock className="h-3 w-28 rounded-full" />
              <SkeletonBlock className="h-7 w-40" />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <SkeletonBlock className="h-12 w-full" />
              <SkeletonBlock className="h-12 w-full" />
              <SkeletonBlock className="h-12 w-full" />
              <SkeletonBlock className="h-12 w-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
