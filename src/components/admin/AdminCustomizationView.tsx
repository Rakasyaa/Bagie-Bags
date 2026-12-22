"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type {
  ColorOption,
  CustomizationOptionSet,
  PhotoFrameMode,
  Product,
  StoreSettings,
} from "@/types";
import {
  deleteColorOptionAction,
  saveColorOptionAction,
  savePhotoFramePriceAction,
  updateProductCustomizationAction,
  uploadAdminImageAction,
} from "@/app/admin/(panel)/actions";
import { AdminSavingToast } from "@/components/admin/AdminSavingToast";
import { Button } from "@/components/ui/Button";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { preparePhoto } from "@/lib/images/prepare-photo";
import { demoActions } from "@/lib/store/demo-store";
import { useDemoState } from "@/lib/store/use-demo-state";

export function AdminCustomizationView({
  initialOptionSets = [],
  initialColorOptions = [],
  initialProducts = [],
  initialSettings,
  liveMode = false,
}: {
  initialOptionSets?: CustomizationOptionSet[];
  initialColorOptions?: ColorOption[];
  initialProducts?: Product[];
  initialSettings?: StoreSettings;
  liveMode?: boolean;
}) {
  const router = useRouter();
  const demo = useDemoState();
  const ready = liveMode || demo.hydrated;

  const optionSets = liveMode ? initialOptionSets : demo.optionSets;
  const colorOptions = liveMode ? initialColorOptions : demo.colorOptions;
  const products = liveMode ? initialProducts : demo.products;
  const settings = liveMode && initialSettings ? initialSettings : demo.settings;

  const [activeSetId, setActiveSetId] = useState(optionSets[0]?.id ?? "bagiee-yarn");
  const [editingColor, setEditingColor] = useState<ColorOption | null>(null);
  const [isNewColor, setIsNewColor] = useState(false);
  const [framePriceInput, setFramePriceInput] = useState<string>("");
  const [frameSaved, setFrameSaved] = useState(false);
  const [colorErr, setColorErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();
  const refPhotoInput = useRef<HTMLInputElement>(null);

  const visibleColors = colorOptions
    .filter((c) => c.setId === activeSetId)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const activeSetName = optionSets.find((s) => s.id === activeSetId)?.name ?? activeSetId;

  function openNewColor() {
    setColorErr(null);
    setIsNewColor(true);
    setEditingColor({
      id: `clr-${Date.now().toString(36)}`,
      setId: activeSetId,
      name: "",
      hex: "#f6c7c9",
      imageUrl: null,
      isActive: true,
      sortOrder: visibleColors.length + 1,
    });
  }

  async function handleRefPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingColor) return;
    setUploading(true);
    setColorErr(null);

    if (liveMode) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "color");
      const res = await uploadAdminImageAction(fd);
      setUploading(false);
      if (!res.ok || !res.data) {
        setColorErr(!res.ok ? res.error : "Gagal upload.");
        return;
      }
      setEditingColor({ ...editingColor, imageUrl: res.data.url });
    } else {
      const res = await preparePhoto(file, {
        maxBytes: 5 * 1024 * 1024,
        acceptedTypes: ["image/jpeg", "image/png", "image/webp"],
      });
      setUploading(false);
      if (!res.ok) {
        setColorErr(res.error);
        return;
      }
      setEditingColor({ ...editingColor, imageUrl: res.photo.previewDataUrl });
    }
  }

  function saveColor(e: React.FormEvent) {
    e.preventDefault();
    if (!editingColor) return;
    if (editingColor.name.trim().length < 2) {
      setColorErr("Nama warna minimal 2 karakter.");
      return;
    }

    if (!liveMode) {
      demoActions.upsertColorOption({ ...editingColor, name: editingColor.name.trim() });
      setEditingColor(null);
      return;
    }

    startTransition(async () => {
      const res = await saveColorOptionAction(editingColor, activeSetName, isNewColor);
      if (!res.ok) {
        setColorErr(res.error);
        return;
      }
      setEditingColor(null);
      router.refresh();
    });
  }

  function updateProductMapping(
    product: Product,
    patch: { optionSetId?: string; enableSlots?: boolean; photoFrame?: PhotoFrameMode },
  ) {
    const fallbackSet = optionSets[0]?.id ?? "bagiee-yarn";
    const nextSlots =
      patch.enableSlots === false
        ? []
        : patch.enableSlots === true && product.customization.colorSlots.length === 0
          ? (["A", "B", "C"] as const).map((key) => ({
              key,
              label: `Warna ${key}`,
              optionSetId: patch.optionSetId ?? fallbackSet,
              required: true,
            }))
          : patch.optionSetId
            ? product.customization.colorSlots.map((s) => ({
                ...s,
                optionSetId: patch.optionSetId!,
              }))
            : product.customization.colorSlots;

    const nextMode = patch.photoFrame ?? product.customization.photoFrame;

    if (!liveMode) {
      demoActions.upsertProduct({
        ...product,
        customization: { colorSlots: nextSlots, photoFrame: nextMode },
      });
      return;
    }

    startTransition(async () => {
      await updateProductCustomizationAction(product.id, product.slug, nextSlots, nextMode);
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header>
        <Eyebrow className="mb-1">Customization Management</Eyebrow>
        <h1 className="display text-[clamp(32px,4vw,48px)]">
          Warna &amp; <em>Konfigurasi.</em>
        </h1>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-ink-soft">
          Kelola katalog warna secara terpisah antara benang Bagiee dan kolaborasi Crafty Crap,
          atur harga tambahan Photo Frame, serta hubungkan opsi customization per produk.
        </p>
      </header>

      {!ready ? (
        <p className="font-mono text-xs text-ink-soft">Memuat data customization...</p>
      ) : (
        <>
          <section className="rounded-[1.5rem] border border-rose bg-ivory p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Eyebrow className="mb-1">Additional Photo Frame</Eyebrow>
                <p className="text-sm font-bold">
                  Harga Tambahan Photo Frame saat ini:{" "}
                  <span className="font-mono text-brand">
                    {formatRupiah(settings.photoFrameAddonPrice)}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-ink-soft">
                  Berlaku saat pelanggan membeli bag charm + tambahan photo frame.
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = Number(framePriceInput || settings.photoFrameAddonPrice);
                  if (!Number.isFinite(val) || val < 0) return;
                  if (!liveMode) {
                    demoActions.updatePhotoFrameAddonPrice(val);
                    setFrameSaved(true);
                    setTimeout(() => setFrameSaved(false), 2500);
                    return;
                  }
                  startTransition(async () => {
                    await savePhotoFramePriceAction(val);
                    setFrameSaved(true);
                    setTimeout(() => setFrameSaved(false), 2500);
                    router.refresh();
                  });
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={framePriceInput || settings.photoFrameAddonPrice}
                  onChange={(e) => setFramePriceInput(e.target.value)}
                  className="w-32 rounded-xl border border-rose bg-cream px-3 py-2 font-mono text-xs focus:border-ink focus:outline-none"
                />
                <Button type="submit" size="sm" disabled={pending}>
                  {frameSaved ? "Tersimpan ✓" : "Simpan Harga"}
                </Button>
              </form>
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-rose bg-ivory p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose/70 pb-4">
              <div className="flex flex-wrap gap-2">
                {optionSets.map((set) => (
                  <button
                    key={set.id}
                    type="button"
                    onClick={() => setActiveSetId(set.id)}
                    className={cn(
                      "rounded-full px-4 py-2 text-xs font-bold transition",
                      activeSetId === set.id
                        ? "bg-ink text-ivory"
                        : "border border-rose bg-cream text-ink hover:border-ink",
                    )}
                  >
                    {set.name} ({colorOptions.filter((c) => c.setId === set.id).length})
                  </button>
                ))}
              </div>
              <Button type="button" size="sm" arrow="+" onClick={openNewColor}>
                Tambah Warna
              </Button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visibleColors.map((color) => (
                <article
                  key={color.id}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-2xl border p-3.5",
                    color.isActive
                      ? "border-rose/80 bg-cream"
                      : "border-rose/40 bg-cream/40 opacity-60",
                  )}
                >
                  <div className="flex items-center gap-3">
                    {color.imageUrl ? (
                      <div className="relative size-10 shrink-0 overflow-hidden rounded-full border border-ink/20">
                        <Image
                          src={color.imageUrl}
                          alt={color.name}
                          fill
                          unoptimized={color.imageUrl.startsWith("data:")}
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <span
                        className="size-10 shrink-0 rounded-full border border-ink/20 shadow-inner"
                        style={{ backgroundColor: color.hex }}
                      />
                    )}
                    <div>
                      <p className="text-xs font-bold">{color.name}</p>
                      <p className="font-mono text-[10px] uppercase text-ink-soft">{color.hex}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        const updated = { ...color, isActive: !color.isActive };
                        if (!liveMode) {
                          demoActions.upsertColorOption(updated);
                          return;
                        }
                        startTransition(async () => {
                          await saveColorOptionAction(updated, activeSetName, false);
                          router.refresh();
                        });
                      }}
                      className="rounded-full border border-rose px-2 py-0.5 text-[10px] hover:border-ink"
                    >
                      {color.isActive ? "Aktif" : "Nonaktif"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setColorErr(null);
                        setIsNewColor(false);
                        setEditingColor(color);
                      }}
                      className="font-bold underline underline-offset-4 hover:text-brand"
                    >
                      Edit
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-rose bg-ivory p-6">
            <Eyebrow className="mb-1">Relasi Produk ↔ Customization</Eyebrow>
            <h2 className="text-xl font-bold tracking-[-0.03em]">
              Atur Opsi Warna &amp; Photo Frame per Produk
            </h2>

            {products.length === 0 ? (
              <p className="mt-4 text-xs text-ink-soft">
                Belum ada produk di database. Tambahkan produk terlebih dahulu di menu Products.
              </p>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-rose/80 font-mono text-[10px] uppercase text-ink-soft">
                      <th className="py-3 pr-4">Produk</th>
                      <th className="py-3 pr-4">Slot A / B / C</th>
                      <th className="py-3 pr-4">Katalog Warna</th>
                      <th className="py-3">Mode Photo Frame</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rose/50">
                    {products.map((p) => {
                      const hasSlots = p.customization.colorSlots.length > 0;
                      const currentSet = p.customization.colorSlots[0]?.optionSetId ?? "";
                      return (
                        <tr key={p.id}>
                          <td className="py-3.5 pr-4 font-bold">{p.name}</td>
                          <td className="py-3.5 pr-4">
                            <label className="inline-flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={hasSlots}
                                disabled={pending}
                                onChange={(e) =>
                                  updateProductMapping(p, { enableSlots: e.target.checked })
                                }
                                className="accent-brand"
                              />
                              <span>{hasSlots ? "Aktif (A, B, C)" : "Tanpa pilihan warna"}</span>
                            </label>
                          </td>
                          <td className="py-3.5 pr-4">
                            {hasSlots ? (
                              <select
                                value={currentSet}
                                disabled={pending}
                                onChange={(e) =>
                                  updateProductMapping(p, { optionSetId: e.target.value })
                                }
                                className="rounded-lg border border-rose bg-cream px-2.5 py-1.5 text-xs focus:border-ink focus:outline-none"
                              >
                                {optionSets.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <Badge tone="muted">—</Badge>
                            )}
                          </td>
                          <td className="py-3.5">
                            <select
                              value={p.customization.photoFrame}
                              disabled={pending}
                              onChange={(e) =>
                                updateProductMapping(p, {
                                  photoFrame: e.target.value as PhotoFrameMode,
                                })
                              }
                              className="rounded-lg border border-rose bg-cream px-2.5 py-1.5 text-xs focus:border-ink focus:outline-none"
                            >
                              <option value="none">Tidak tersedia</option>
                              <option value="optional">
                                Opsional (+{formatRupiah(settings.photoFrameAddonPrice)})
                              </option>
                              <option value="required">Wajib upload foto (Standalone)</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {editingColor ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingColor(null);
          }}
        >
          <form
            onSubmit={saveColor}
            className="w-full max-w-md rounded-[1.75rem] border border-rose bg-cream p-6 shadow-2xl"
          >
            <Eyebrow className="mb-1">Opsi Warna</Eyebrow>
            <h2 className="text-xl font-bold">{editingColor.name || "Tambah Warna Baru"}</h2>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold">Nama Warna *</label>
                <input
                  type="text"
                  value={editingColor.name}
                  onChange={(e) => setEditingColor({ ...editingColor, name: e.target.value })}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">Kode Warna (Hex)</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={editingColor.hex}
                    onChange={(e) => setEditingColor({ ...editingColor, hex: e.target.value })}
                    className="h-10 w-14 cursor-pointer rounded-lg border border-rose bg-ivory p-1"
                  />
                  <input
                    type="text"
                    value={editingColor.hex}
                    onChange={(e) => setEditingColor({ ...editingColor, hex: e.target.value })}
                    className="flex-1 rounded-xl border border-rose bg-ivory px-3.5 py-2.5 font-mono text-xs focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  Foto Referensi Warna (opsional)
                </label>
                <input
                  ref={refPhotoInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleRefPhoto}
                  className="sr-only"
                />
                <div className="flex items-center gap-3">
                  {editingColor.imageUrl ? (
                    <div className="relative size-12 overflow-hidden rounded-full border border-rose">
                      <Image
                        src={editingColor.imageUrl}
                        alt="Referensi warna"
                        fill
                        unoptimized={editingColor.imageUrl.startsWith("data:")}
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={() => refPhotoInput.current?.click()}
                  >
                    {uploading
                      ? "Mengunggah..."
                      : editingColor.imageUrl
                        ? "Ganti Foto"
                        : "Upload Foto Referensi"}
                  </Button>
                  {editingColor.imageUrl ? (
                    <button
                      type="button"
                      onClick={() => setEditingColor({ ...editingColor, imageUrl: null })}
                      className="text-xs text-brand"
                    >
                      Hapus
                    </button>
                  ) : null}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={editingColor.isActive}
                  onChange={(e) => setEditingColor({ ...editingColor, isActive: e.target.checked })}
                  className="accent-brand"
                />
                Aktif (tampil di halaman produk)
              </label>

              {colorErr ? <p className="text-xs text-brand">{colorErr}</p> : null}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-rose/60 pt-4">
              {!isNewColor ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (!liveMode) {
                      demoActions.deleteColorOption(editingColor.id);
                      setEditingColor(null);
                      return;
                    }
                    startTransition(async () => {
                      await deleteColorOptionAction(editingColor.id);
                      setEditingColor(null);
                      router.refresh();
                    });
                  }}
                  className="text-xs font-bold text-brand hover:underline"
                >
                  Hapus warna
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditingColor(null)}>
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={pending || uploading}>
                  {pending ? "Menyimpan..." : "Simpan"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      ) : null}

      <AdminSavingToast
        pending={pending || uploading}
        pendingLabel={uploading ? "Mengunggah foto referensi warna..." : "Menyimpan pengaturan customization..."}
      />
    </div>
  );
}
