"use client";

import { cn } from "@/lib/cn";

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  size = "md",
  label = "Jumlah",
}: {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  size?: "sm" | "md";
  label?: string;
}) {
  const btn = cn(
    "grid place-items-center rounded-full transition hover:bg-blush disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent",
    size === "sm" ? "size-7 text-sm" : "size-9 text-base",
  );

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-rose bg-ivory p-1",
        size === "sm" ? "text-xs" : "text-sm",
      )}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className={btn}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Kurangi jumlah"
      >
        −
      </button>
      <output
        className={cn("text-center font-mono tabular-nums", size === "sm" ? "w-6" : "w-8")}
        aria-live="polite"
      >
        {value}
      </output>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Tambah jumlah"
      >
        +
      </button>
    </div>
  );
}

