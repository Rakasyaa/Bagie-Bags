"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { CollectionTag, Product, PromoCode, Promotion } from "@/types";
import {
  deletePromoCodeAction,
  saveProductAction,
  savePromoCodeAction,
  savePromotionBannerAction,
} from "@/app/admin/(panel)/actions";
import { AdminSavingToast } from "@/components/admin/AdminSavingToast";
import { Button } from "@/components/ui/Button";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { collectionLabel } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { demoActions } from "@/lib/store/demo-store";
import { useDemoState } from "@/lib/store/use-demo-state";

const TAGS: CollectionTag[] = ["best-seller", "new-arrival", "seasonal"];

export function AdminPromotionsView({
  initialBanner = null,
  initialPromoCodes = [],
  initialProducts = [],
  liveMode = false,
}: {
  initialBanner?: Promotion | null;
  initialPromoCodes?: PromoCode[];
  initialProducts?: Product[];
  liveMode?: boolean;
}) {
  const router = useRouter();
  const demo = useDemoState();
  const ready = liveMode || demo.hydrated;
  const banner = liveMode ? initialBanner : demo.promotions[0];
  const promoCodes = liveMode ? initialPromoCodes : demo.promoCodes;
  const products = liveMode ? initialProducts : demo.products;
  const [pending, startTransition] = useTransition();

  const [bannerDraft, setBannerDraft] = useState<Promotion | null>(null);
  const [bannerSaved, setBannerSaved] = useState(false);

  const [newCode, setNewCode] = useState({
    code: "",
    title: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: 10,
    minPurchase: 20000,
    validUntil: "2026-12-31",
  });
  const [codeError, setCodeError] = useState<string | null>(null);

  const activeBanner = bannerDraft ?? banner;

  function saveBanner(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBanner) return;
    if (!liveMode) {
      demoActions.updatePromotion(activeBanner);
      setBannerSaved(true);
      setTimeout(() => setBannerSaved(false), 2500);
      return;
    }
    startTransition(async () => {
      await savePromotionBannerAction(activeBanner);
      setBannerSaved(true);
      setTimeout(() => setBannerSaved(false), 2500);
      router.refresh();
    });
  }

  function addPromoCode(e: React.FormEvent) {
    e.preventDefault();
    setCodeError(null);
    const code = newCode.code.trim().toUpperCase().replace(/\s+/g, "");
    if (code.length < 3 || newCode.title.trim().length < 2) {
      setCodeError("Kode minimal 3 karakter dan judul wajib diisi.");
      return;
    }
    const item: PromoCode = {
      id: `code-${Date.now().toString(36)}`,
      code,
      title: newCode.title.trim(),
      description:
        newCode.discountType === "percentage"
          ? `Diskon ${newCode.discountValue}% min. belanja ${formatRupiah(newCode.minPurchase)}`
          : `Potongan ${formatRupiah(newCode.discountValue)} min. belanja ${formatRupiah(newCode.minPurchase)}`,
      discountType: newCode.discountType,
      discountValue: newCode.discountValue,
      minPurchase: newCode.minPurchase,
      isActive: true,
      validUntil: newCode.validUntil,
    };
    if (!liveMode) {
      demoActions.upsertPromoCode(item);
      setNewCode({ ...newCode, code: "", title: "" });
      return;
    }
    startTransition(async () => {
      await savePromoCodeAction(item, true);
      setNewCode({ ...newCode, code: "", title: "" });
      router.refresh();
    });
  }

  function toggleProductCollection(productId: string, tag: CollectionTag) {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    const has = product.collections.includes(tag);
    const updated: Product = {
      ...product,
      collections: has
        ? product.collections.filter((t) => t !== tag)
        : [...product.collections, tag],
    };
    if (!liveMode) {
      demoActions.upsertProduct(updated);
      return;
    }
    startTransition(async () => {
      await saveProductAction(updated, false);
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header>
        <Eyebrow className="mb-1">Promotion Management</Eyebrow>
        <h1 className="display text-[clamp(32px,4vw,48px)]">
          Banner, Promo &amp; <em>Koleksi.</em>
        </h1>
      </header>

      {!ready ? (
        <p className="font-mono text-xs text-ink-soft">Memuat promosi...</p>
      ) : (
        <>
          {/* Homepage Banner */}
          {activeBanner ? (
            <section className="rounded-[1.75rem] border border-rose bg-ivory p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose/70 pb-4">
                <div>
                  <Eyebrow className="mb-1">Homepage Banner</Eyebrow>
                  <h2 className="text-xl font-bold">Banner Limited Drop / Seasonal</h2>
                </div>
                <Badge tone={activeBanner.isActive ? "blush" : "muted"}>
                  {activeBanner.isActive ? "Aktif" : "Nonaktif"}
                </Badge>
              </div>

              <form onSubmit={saveBanner} className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold">Eyebrow</label>
                  <input
                    type="text"
                    value={activeBanner.eyebrow}
                    onChange={(e) =>
                      setBannerDraft({ ...activeBanner, eyebrow: e.target.value })
                    }
                    className="w-full rounded-xl border border-rose bg-cream px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Dekorasi Angka (mis. 10/31)</label>
                  <input
                    type="text"
                    value={activeBanner.decoration}
                    onChange={(e) =>
                      setBannerDraft({ ...activeBanner, decoration: e.target.value })
                    }
                    className="w-full rounded-xl border border-rose bg-cream px-3.5 py-2.5 font-mono text-xs focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Judul Utama</label>
                  <input
                    type="text"
                    value={activeBanner.titleLines.join(" / ")}
                    onChange={(e) =>
                      setBannerDraft({
                        ...activeBanner,
                        titleLines: e.target.value.split("/").map((s) => s.trim()),
                      })
                    }
                    className="w-full rounded-xl border border-rose bg-cream px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Kata Emphasis (Italic)</label>
                  <input
                    type="text"
                    value={activeBanner.titleEmphasis}
                    onChange={(e) =>
                      setBannerDraft({ ...activeBanner, titleEmphasis: e.target.value })
                    }
                    className="w-full rounded-xl border border-rose bg-cream px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Label Tombol CTA</label>
                  <input
                    type="text"
                    value={activeBanner.ctaLabel}
                    onChange={(e) =>
                      setBannerDraft({ ...activeBanner, ctaLabel: e.target.value })
                    }
                    className="w-full rounded-xl border border-rose bg-cream px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                  />
                </div>
                <div className="flex items-end">
                  <label className="inline-flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={activeBanner.isActive}
                      onChange={(e) =>
                        setBannerDraft({ ...activeBanner, isActive: e.target.checked })
                      }
                      className="accent-brand"
                    />
                    Tampilkan banner di homepage
                  </label>
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" size="sm">
                    {bannerSaved ? "Banner Tersimpan ✓" : "Simpan Banner"}
                  </Button>
                </div>
              </form>
            </section>
          ) : null}

          {/* Promo & Discount Codes */}
          <section className="rounded-[1.75rem] border border-rose bg-ivory p-6">
            <Eyebrow className="mb-1">Promo &amp; Discount</Eyebrow>
            <h2 className="text-xl font-bold">Kode Voucher Promo</h2>

            <form
              onSubmit={addPromoCode}
              className="mt-4 grid gap-3 rounded-2xl bg-cream p-4 sm:grid-cols-2 lg:grid-cols-6"
            >
              <input
                type="text"
                placeholder="Kode (CHARM15)"
                value={newCode.code}
                onChange={(e) => setNewCode({ ...newCode, code: e.target.value })}
                className="rounded-xl border border-rose bg-ivory px-3 py-2 font-mono text-xs uppercase focus:border-ink focus:outline-none"
              />
              <input
                type="text"
                placeholder="Nama promo"
                value={newCode.title}
                onChange={(e) => setNewCode({ ...newCode, title: e.target.value })}
                className="rounded-xl border border-rose bg-ivory px-3 py-2 text-xs focus:border-ink focus:outline-none lg:col-span-2"
              />
              <select
                value={newCode.discountType}
                onChange={(e) =>
                  setNewCode({
                    ...newCode,
                    discountType: e.target.value as "percentage" | "fixed",
                  })
                }
                className="rounded-xl border border-rose bg-ivory px-3 py-2 text-xs focus:border-ink focus:outline-none"
              >
                <option value="percentage">Persentase (%)</option>
                <option value="fixed">Nominal (Rp)</option>
              </select>
              <input
                type="number"
                min={1}
                value={newCode.discountValue}
                onChange={(e) => setNewCode({ ...newCode, discountValue: Number(e.target.value) })}
                className="rounded-xl border border-rose bg-ivory px-3 py-2 font-mono text-xs focus:border-ink focus:outline-none"
              />
              <Button type="submit" size="sm" arrow="+">
                Tambah
              </Button>
              {codeError ? (
                <p className="text-xs text-brand sm:col-span-2 lg:col-span-6">{codeError}</p>
              ) : null}
            </form>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {promoCodes.map((p) => (
                <article
                  key={p.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-rose/80 bg-cream p-4 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-ink px-2 py-0.5 font-mono font-bold text-ivory">
                        {p.code}
                      </span>
                      <Badge tone={p.isActive ? "blush" : "muted"}>
                        {p.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </div>
                    <p className="mt-2 font-bold">{p.title}</p>
                    <p className="text-ink-soft">{p.description}</p>
                    <p className="mt-1 font-mono text-[10px] text-ink-soft">
                      Berlaku s/d {p.validUntil}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        const updated = { ...p, isActive: !p.isActive };
                        if (!liveMode) {
                          demoActions.upsertPromoCode(updated);
                          return;
                        }
                        startTransition(async () => {
                          await savePromoCodeAction(updated, false);
                          router.refresh();
                        });
                      }}
                      className="text-[11px] font-bold underline underline-offset-4"
                    >
                      {p.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        if (!liveMode) {
                          demoActions.deletePromoCode(p.id);
                          return;
                        }
                        startTransition(async () => {
                          await deletePromoCodeAction(p.id);
                          router.refresh();
                        });
                      }}
                      className="text-[11px] text-brand hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Best Seller, New Arrival & Seasonal Quick Curation */}
          <section className="rounded-[1.75rem] border border-rose bg-ivory p-6">
            <Eyebrow className="mb-1">Kurasi Cepat</Eyebrow>
            <h2 className="text-xl font-bold">Best Seller, New Arrival &amp; Seasonal</h2>
            <p className="mt-1 text-xs text-ink-soft">
              Aktifkan atau nonaktifkan badge koleksi tiap produk untuk tampilan katalog toko.
            </p>

            <div className="mt-4 divide-y divide-rose/50">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div>
                    <p className="font-bold">{p.name}</p>
                    <p className="font-mono text-[10px] text-ink-soft">{formatRupiah(p.price)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {TAGS.map((tag) => {
                      const active = p.collections.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          disabled={pending}
                          onClick={() => toggleProductCollection(p.id, tag)}
                          className={cn(
                            "rounded-full border px-3 py-1 font-mono text-[10px] transition disabled:opacity-60",
                            active
                              ? "border-ink bg-ink text-ivory"
                              : "border-rose bg-cream text-ink-soft hover:border-ink hover:text-ink",
                          )}
                        >
                          {collectionLabel[tag]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <AdminSavingToast pending={pending} pendingLabel="Menyimpan perubahan promosi..." />
    </div>
  );
}

