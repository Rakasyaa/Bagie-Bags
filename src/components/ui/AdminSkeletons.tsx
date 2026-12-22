import { LoadingStatusPill, SkeletonBlock } from "@/components/ui/Skeletons";

/** Skeleton seluruh shell admin saat sesi admin sedang diverifikasi di layout. */
export function AdminShellSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat panel admin"
      className="flex min-h-screen flex-col bg-cream lg:flex-row"
    >
      <aside className="hidden w-64 shrink-0 border-r border-rose bg-ivory p-5 lg:flex lg:flex-col lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <SkeletonBlock className="size-11 rounded-full" />
            <div className="space-y-1.5">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-2.5 w-16 rounded-full" />
            </div>
          </div>
          <div className="mt-8 space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-10 w-full rounded-xl" />
            ))}
          </div>
        </div>
        <div className="border-t border-rose/60 pt-4 space-y-2">
          <SkeletonBlock className="h-3.5 w-40" />
          <SkeletonBlock className="h-3 w-28" />
        </div>
      </aside>
      <main className="flex-1 px-5 py-7 md:px-10 md:py-9">
        <AdminDashboardSkeleton />
      </main>
    </div>
  );
}

/** Skeleton header + 6 kartu metrik + tabel pesanan terbaru untuk `/admin`. */
export function AdminDashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat dashboard admin" className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-36 rounded-full" />
          <SkeletonBlock className="h-11 w-64" />
        </div>
        <LoadingStatusPill label="Memuat ringkasan toko..." />
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-[1.5rem] border border-rose/70 bg-ivory p-5 space-y-3">
            <SkeletonBlock className="h-3 w-32 rounded-full" />
            <SkeletonBlock className="h-9 w-28" />
            <SkeletonBlock className="h-3 w-40 rounded-full" />
          </div>
        ))}
      </section>

      <section className="rounded-[1.75rem] border border-rose/70 bg-ivory p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <SkeletonBlock className="h-3 w-28 rounded-full" />
            <SkeletonBlock className="h-6 w-40" />
          </div>
          <SkeletonBlock className="h-4 w-24 rounded-full" />
        </div>
        <div className="space-y-3 pt-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </section>
    </div>
  );
}

/** Skeleton untuk halaman Product Management (`/admin/products`). */
export function AdminProductsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat daftar produk" className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-32 rounded-full" />
          <SkeletonBlock className="h-11 w-56" />
        </div>
        <LoadingStatusPill label="Memuat katalog produk..." />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-rose/70 bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between">
        <SkeletonBlock className="h-9 w-full rounded-full sm:w-72" />
        <div className="flex flex-wrap gap-2">
          <SkeletonBlock className="h-8 w-20 rounded-full" />
          <SkeletonBlock className="h-8 w-16 rounded-full" />
          <SkeletonBlock className="h-8 w-16 rounded-full" />
          <SkeletonBlock className="h-8 w-20 rounded-full" />
        </div>
      </div>

      <div className="rounded-[1.5rem] border border-rose/70 bg-ivory p-4 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 py-1.5">
            <SkeletonBlock className="size-12 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <SkeletonBlock className="h-4 w-44" />
              <SkeletonBlock className="h-3 w-28 rounded-full" />
            </div>
            <SkeletonBlock className="hidden h-4 w-20 sm:block" />
            <SkeletonBlock className="hidden h-6 w-16 rounded-full md:block" />
            <SkeletonBlock className="h-8 w-24 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Skeleton untuk halaman Order Management (`/admin/orders`). */
export function AdminOrdersSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat daftar pesanan" className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-32 rounded-full" />
          <SkeletonBlock className="h-11 w-56" />
          <SkeletonBlock className="h-3.5 w-80 max-w-full" />
        </div>
        <LoadingStatusPill label="Memuat pesanan & bukti bayar..." />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-rose/70 bg-ivory p-4 lg:flex-row lg:items-center lg:justify-between">
        <SkeletonBlock className="h-9 w-full rounded-full lg:w-72" />
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-7 w-20 rounded-full" />
          ))}
        </div>
      </div>

      <div className="rounded-[1.5rem] border border-rose/70 bg-ivory p-4 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

/** Skeleton untuk halaman Customization Management (`/admin/customization`). */
export function AdminCustomizationSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat pengaturan custom" className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-40 rounded-full" />
          <SkeletonBlock className="h-11 w-72" />
        </div>
        <LoadingStatusPill label="Memuat opsi warna & slot..." />
      </div>

      <div className="rounded-[1.75rem] border border-rose/70 bg-ivory p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <SkeletonBlock className="h-9 w-32 rounded-full" />
            <SkeletonBlock className="h-9 w-36 rounded-full" />
          </div>
          <SkeletonBlock className="h-9 w-32 rounded-full" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      </div>

      <div className="rounded-[1.75rem] border border-rose/70 bg-ivory p-6 space-y-3">
        <SkeletonBlock className="h-5 w-48" />
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-12 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

/** Skeleton untuk halaman User Management (`/admin/users`). */
export function AdminUsersSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat data pelanggan" className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-32 rounded-full" />
          <SkeletonBlock className="h-11 w-60" />
          <SkeletonBlock className="h-3.5 w-80 max-w-full" />
        </div>
        <LoadingStatusPill label="Memuat daftar pelanggan..." />
      </div>

      <div className="rounded-2xl border border-rose/70 bg-ivory p-4">
        <SkeletonBlock className="h-9 w-full rounded-full sm:w-80" />
      </div>

      <div className="rounded-[1.5rem] border border-rose/70 bg-ivory p-4 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

/** Skeleton untuk halaman Promotion Management (`/admin/promotions`). */
export function AdminPromotionsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat promosi" className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-36 rounded-full" />
          <SkeletonBlock className="h-11 w-72" />
        </div>
        <LoadingStatusPill label="Memuat banner & kode promo..." />
      </div>

      <div className="rounded-[1.75rem] border border-rose/70 bg-ivory p-6 space-y-4">
        <SkeletonBlock className="h-5 w-52" />
        <div className="grid gap-4 sm:grid-cols-2">
          <SkeletonBlock className="h-11 w-full" />
          <SkeletonBlock className="h-11 w-full" />
          <SkeletonBlock className="h-11 w-full" />
          <SkeletonBlock className="h-11 w-full" />
        </div>
      </div>

      <div className="rounded-[1.75rem] border border-rose/70 bg-ivory p-6 space-y-3">
        <SkeletonBlock className="h-5 w-44" />
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-12 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
