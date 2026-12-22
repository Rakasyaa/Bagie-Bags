"use client";

import { cn } from "@/lib/cn";

/**
 * Pill mengambang di pojok kanan bawah panel admin agar admin selalu tahu saat
 * perubahan sedang dikirim ke server atau sudah berhasil disimpan (tidak terasa stuck).
 */
export function AdminSavingToast({
  pending,
  pendingLabel = "Menyimpan perubahan ke server...",
  notice,
}: {
  pending: boolean;
  pendingLabel?: string;
  notice?: { type: "success" | "error"; text: string } | null;
}) {
  if (!pending && !notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "animate-fade-up fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs shadow-lg backdrop-blur-md",
        pending
          ? "border-rose bg-ivory/95 text-ink"
          : notice?.type === "error"
            ? "border-brand/40 bg-ivory/95 text-brand"
            : "border-ink/20 bg-ink text-ivory",
      )}
    >
      {pending ? (
        <>
          <span
            aria-hidden="true"
            className="size-3.5 shrink-0 rounded-full border-2 border-brand/30 border-t-brand animate-spin"
          />
          <span className="font-semibold">{pendingLabel}</span>
        </>
      ) : notice ? (
        <>
          <span aria-hidden="true" className="font-bold">
            {notice.type === "error" ? "!" : "✓"}
          </span>
          <span className="font-semibold">{notice.text}</span>
        </>
      ) : null}
    </div>
  );
}
