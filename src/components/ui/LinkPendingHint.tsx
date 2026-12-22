"use client";

import { useLinkStatus } from "next/link";
import { cn } from "@/lib/cn";

/**
 * Indikator halus berbasis `useLinkStatus` Next.js 16.
 * Hanya muncul jika transisi rute membutuhkan waktu > 100ms, sehingga navigasi
 * cepat tidak berkedip, sementara navigasi di jaringan lambat tetap responsif.
 */
export function LinkPendingSpinner({ className }: { className?: string }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;

  return (
    <span
      aria-hidden="true"
      style={{
        opacity: 0,
        animation: "link-hint-in 180ms ease 100ms forwards",
      }}
      className={cn(
        "inline-block size-3 shrink-0 rounded-full border-[1.5px] border-current border-t-transparent animate-spin",
        className,
      )}
    />
  );
}

/** Overlay tipis pada kartu produk saat diklik menuju halaman detail. */
export function CardPendingOverlay() {
  const { pending } = useLinkStatus();
  if (!pending) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        opacity: 0,
        animation: "link-hint-in 160ms ease 80ms forwards",
      }}
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-cream/65 backdrop-blur-[2px]"
    >
      <span className="inline-flex items-center gap-2 rounded-full border border-rose bg-ivory px-3.5 py-1.5 font-mono text-[10px] font-medium text-ink shadow-sm">
        <span className="size-3 rounded-full border-[1.5px] border-brand border-t-transparent animate-spin" />
        Membuka...
      </span>
    </div>
  );
}
