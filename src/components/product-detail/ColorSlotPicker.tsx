"use client";

import Image from "next/image";
import { useState } from "react";
import type { ColorOption, ColorSlotConfig, SlotKey } from "@/types";
import { cn } from "@/lib/cn";

export function ColorSlotPicker({
  slots,
  options,
  selected,
  errors,
  onSelect,
}: {
  slots: ColorSlotConfig[];
  options: ColorOption[];
  selected: Partial<Record<SlotKey, string>>;
  errors: Partial<Record<SlotKey, string>>;
  onSelect: (slot: SlotKey, optionId: string) => void;
}) {
  const [openSlot, setOpenSlot] = useState<SlotKey | null>(slots[0]?.key ?? null);

  function handleSelect(slotIndex: number, slot: ColorSlotConfig, optionId: string) {
    onSelect(slot.key, optionId);
    // Buka slot berikutnya otomatis jika belum dipilih agar alur terasa mulus
    const next = slots[slotIndex + 1];
    if (next && !selected[next.key]) {
      setOpenSlot(next.key);
    }
  }

  return (
    <div className="space-y-2.5">
      {slots.map((slot, index) => {
        const slotOptions = options.filter((o) => o.setId === slot.optionSetId && o.isActive);
        const chosenId = selected[slot.key];
        const chosen = slotOptions.find((o) => o.id === chosenId);
        const isOpen = openSlot === slot.key;
        const error = errors[slot.key];

        return (
          <div
            key={slot.key}
            className={cn(
              "overflow-hidden rounded-2xl border bg-ivory transition-colors",
              error ? "border-brand" : isOpen ? "border-ink" : "border-rose/80",
            )}
          >
            <button
              type="button"
              onClick={() => setOpenSlot(isOpen ? null : slot.key)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full font-mono text-[11px] font-medium",
                    chosen ? "bg-ink text-ivory" : "bg-blush text-ink",
                  )}
                >
                  {slot.key}
                </span>
                <div>
                  <p className="text-xs font-bold">
                    {slot.key} Color — {slot.label}
                    {slot.required ? <span className="ml-1 text-brand">*</span> : null}
                  </p>
                  {slot.hint ? (
                    <p className="text-[11px] text-ink-soft">{slot.hint}</p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {chosen ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-2.5 py-1 text-[11px] font-medium">
                    <span
                      className="size-3.5 rounded-full border border-ink/20"
                      style={{ backgroundColor: chosen.hex }}
                    />
                    {chosen.name}
                  </span>
                ) : (
                  <span className="font-mono text-[10px] text-ink-soft">Belum dipilih</span>
                )}
                <span aria-hidden className="text-sm text-ink-soft">
                  {isOpen ? "−" : "+"}
                </span>
              </div>
            </button>

            {isOpen ? (
              <div className="border-t border-rose/50 px-4 pb-4 pt-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label={`Pilih ${slot.key} Color`}>
                  {slotOptions.map((option) => {
                    const active = option.id === chosenId;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleSelect(index, slot, option.id)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition",
                          active
                            ? "border-ink bg-blush-soft font-bold text-ink ring-1 ring-ink"
                            : "border-rose/60 bg-cream/60 text-ink hover:border-ink/50 hover:bg-cream",
                        )}
                      >
                        {option.imageUrl ? (
                          <span className="relative size-6 shrink-0 overflow-hidden rounded-full border border-ink/20">
                            <Image src={option.imageUrl} alt={option.name} fill sizes="24px" className="object-cover" />
                          </span>
                        ) : (
                          <span
                            className="size-6 shrink-0 rounded-full border border-ink/20 shadow-inner"
                            style={{ backgroundColor: option.hex }}
                          />
                        )}
                        <span className="truncate">{option.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="border-t border-brand/20 bg-brand/5 px-4 py-2 text-[11px] font-medium text-brand">
                {error}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

