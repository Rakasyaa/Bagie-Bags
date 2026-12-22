"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type {
  Category,
  ColorOption,
  Product,
  SelectedColor,
  SlotKey,
  StoreSettings,
  UploadedPhoto,
} from "@/types";
import { ProductGallery } from "./ProductGallery";
import { ColorSlotPicker } from "./ColorSlotPicker";
import { PhotoFrameOption } from "./PhotoFrameOption";
import { notifyNavigationStart } from "@/components/layout/NavigationProgress";
import { Button } from "@/components/ui/Button";
import { Price } from "@/components/ui/Price";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { cartActions } from "@/lib/cart/cart-store";
import {
  availabilityLabel,
  canPurchase,
  collectionLabel,
  getAvailability,
  getMaxQuantity,
} from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";
import { getAddonPrice, getUnitPrice } from "@/lib/pricing";
import { useDemoState } from "@/lib/store/use-demo-state";
import { validateConfiguration, type ConfigurationErrors } from "@/lib/validation/customization";

export function ProductConfigurator({
  initialProduct,
  category,
  initialColorOptions,
  initialSettings,
  liveMode = false,
}: {
  initialProduct: Product;
  category?: Category;
  initialColorOptions: ColorOption[];
  initialSettings: StoreSettings;
  liveMode?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const demo = useDemoState();

  // Jika liveMode (Supabase), pakai langsung data server. Jika mode mock, baca demo store.
  const product = useMemo(() => {
    if (liveMode || !demo.hydrated) return initialProduct;
    return demo.products.find((p) => p.id === initialProduct.id) ?? initialProduct;
  }, [demo.hydrated, demo.products, initialProduct, liveMode]);

  const colorOptions = !liveMode && demo.hydrated ? demo.colorOptions : initialColorOptions;
  const settings = !liveMode && demo.hydrated ? demo.settings : initialSettings;

  // Support prefill warna dari fitur "Beli Lagi / Reuse Custom Config" (?a=...&b=...&c=...)
  const initialColors = useMemo(() => {
    const map: Partial<Record<SlotKey, string>> = {};
    for (const slot of product.customization.colorSlots) {
      const param = searchParams.get(slot.key.toLowerCase());
      if (param && colorOptions.some((o) => o.id === param && o.setId === slot.optionSetId && o.isActive)) {
        map[slot.key] = param;
      }
    }
    return map;
  }, [colorOptions, product.customization.colorSlots, searchParams]);

  const [selectedColors, setSelectedColors] = useState<Partial<Record<SlotKey, string>>>(initialColors);
  const [photoFrameSelected, setPhotoFrameSelected] = useState(
    product.customization.photoFrame === "required" || searchParams.get("frame") === "1",
  );
  const [photo, setPhoto] = useState<UploadedPhoto | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [errors, setErrors] = useState<ConfigurationErrors>({ colors: {} });
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const availability = getAvailability(product);
  const purchasable = canPurchase(availability);
  const maxQty = Math.max(1, getMaxQuantity(product));

  const effectivePhotoFrame =
    product.customization.photoFrame === "required" ? true : photoFrameSelected;

  const addonPrice = getAddonPrice(product, effectivePhotoFrame, settings);
  const unitPrice = getUnitPrice(product, effectivePhotoFrame, settings);
  const lineTotal = unitPrice * quantity;

  const resolvedColors: SelectedColor[] = useMemo(() => {
    return product.customization.colorSlots.flatMap((slot) => {
      const opt = colorOptions.find((o) => o.id === selectedColors[slot.key]);
      return opt
        ? [{ slot: slot.key, label: slot.label, optionId: opt.id, name: opt.name, hex: opt.hex }]
        : [];
    });
  }, [colorOptions, product.customization.colorSlots, selectedColors]);

  function handleSelectColor(slot: SlotKey, optionId: string) {
    setSelectedColors((prev) => ({ ...prev, [slot]: optionId }));
    setErrors((prev) => {
      const nextColors = { ...prev.colors };
      delete nextColors[slot];
      return { ...prev, colors: nextColors };
    });
    setFeedback(null);
  }

  function tryAddToCart(): boolean {
    setFeedback(null);
    if (!purchasable) {
      setFeedback({ type: "error", message: "Produk ini sedang habis." });
      return false;
    }

    const validation = validateConfiguration(
      product,
      {
        colors: selectedColors,
        photoFrame: effectivePhotoFrame,
        hasPhoto: Boolean(photo),
      },
      colorOptions,
    );

    if (!validation.valid) {
      setErrors(validation.errors);
      setFeedback({
        type: "error",
        message: "Lengkapi seluruh pilihan customization wajib sebelum menambahkan ke keranjang.",
      });
      return false;
    }

    const result = cartActions.add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0]?.url ?? null,
      basePrice: product.price,
      addonPrice,
      unitPrice,
      quantity,
      maxQuantity: maxQty,
      customization: {
        colors: resolvedColors,
        photoFrame: {
          selected: effectivePhotoFrame,
          price: addonPrice,
          photo: effectivePhotoFrame ? photo : null,
        },
      },
    });

    if (!result.ok) {
      setFeedback({ type: "error", message: result.error });
      return false;
    }

    setErrors({ colors: {} });
    setFeedback({
      type: "success",
      message: `${product.name} (${quantity}×) berhasil masuk ke keranjang.`,
    });
    return true;
  }

  function handleBuyNow() {
    if (tryAddToCart()) {
      notifyNavigationStart();
      router.push("/checkout");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-[5%] pb-24 pt-8">
      <Link
        href="/products"
        className="inline-flex items-center gap-2 font-mono text-[11px] text-ink transition hover:text-brand"
      >
        ← Kembali ke produk
      </Link>

      <div className="mt-7 grid gap-10 lg:grid-cols-[1.08fr_1fr] lg:gap-16">
        {/* 1. Foto Produk */}
        <ProductGallery images={product.images} name={product.name} />

        {/* 2. Info & Customization Terintegrasi */}
        <div className="space-y-6">
          <header>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Eyebrow className="mb-0">
                {product.collaboration
                  ? `Bagiee × ${product.collaboration}`
                  : (category?.name ?? "Bagiee Collection")}
              </Eyebrow>
              {product.collections.map((c) => (
                <Badge key={c} tone="blush">
                  {collectionLabel[c]}
                </Badge>
              ))}
              <Badge
                tone={
                  availability === "out_of_stock"
                    ? "brand"
                    : availability === "in_stock"
                      ? "ivory"
                      : "ink"
                }
              >
                {availabilityLabel[availability]}
                {availability === "low_stock" ? ` (${product.stock} tersisa)` : ""}
              </Badge>
            </div>

            <h1 className="display text-[clamp(38px,5vw,56px)]">{product.name}</h1>
            <p className="mt-2 text-sm font-medium text-ink-soft">{product.tagline}</p>

            <div className="mt-4">
              <Price value={product.price} compareAt={product.compareAtPrice} size="lg" />
              {product.customization.photoFrame === "optional" ? (
                <p className="mt-1 font-mono text-[10px] text-ink-soft">
                  *Harga belum termasuk custom photo frame (+{formatRupiah(settings.photoFrameAddonPrice)})
                </p>
              ) : null}
            </div>

            <p className="mt-5 text-sm leading-[1.85] text-ink-soft">{product.description}</p>

            {product.needsReview ? (
              <p className="mt-3 rounded-xl bg-blush-soft px-3.5 py-2 text-[11px] text-wine">
                Catatan: Foto & harga sementara untuk preview katalog — dapat diperbarui admin kapan saja.
              </p>
            ) : null}
          </header>

          {/* Step 2: Customization Options */}
          {product.customization.colorSlots.length > 0 || product.customization.photoFrame !== "none" ? (
            <section className="space-y-4 border-t border-rose/80 pt-6" aria-label="Customization">
              <div className="flex items-baseline justify-between">
                <Eyebrow className="mb-0">Personalisasi Charm</Eyebrow>
                {product.customization.colorSlots.length > 0 ? (
                  <span className="font-mono text-[10px] text-ink-soft">
                    {resolvedColors.length}/{product.customization.colorSlots.length} warna dipilih
                  </span>
                ) : null}
              </div>

              {product.customization.colorSlots.length > 0 ? (
                <ColorSlotPicker
                  slots={product.customization.colorSlots}
                  options={colorOptions}
                  selected={selectedColors}
                  errors={errors.colors}
                  onSelect={handleSelectColor}
                />
              ) : null}

              <PhotoFrameOption
                mode={product.customization.photoFrame}
                addonPrice={settings.photoFrameAddonPrice}
                uploadRules={settings.photoUpload}
                selected={photoFrameSelected}
                photo={photo}
                error={errors.photo}
                onToggle={(next) => {
                  setPhotoFrameSelected(next);
                  setErrors((prev) => ({ ...prev, photo: undefined }));
                  setFeedback(null);
                }}
                onPhotoChange={(nextPhoto) => {
                  setPhoto(nextPhoto);
                  setErrors((prev) => ({ ...prev, photo: undefined }));
                  setFeedback(null);
                }}
              />
            </section>
          ) : null}

          {/* Step 3: Ringkasan Pilihan */}
          {resolvedColors.length > 0 || effectivePhotoFrame ? (
            <section className="rounded-2xl border border-rose/70 bg-ivory p-4" aria-label="Ringkasan pilihan">
              <p className="eyebrow mb-2.5 text-ink-soft">Ringkasan Pilihanmu</p>
              <div className="flex flex-wrap gap-2">
                {resolvedColors.map((c) => (
                  <span
                    key={c.slot}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose/70 bg-cream px-3 py-1 text-[11px]"
                  >
                    <span
                      className="size-3 rounded-full border border-ink/20"
                      style={{ backgroundColor: c.hex }}
                    />
                    <strong className="font-mono text-[10px]">{c.slot}:</strong> {c.name}
                  </span>
                ))}
                {effectivePhotoFrame ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-blush-soft px-3 py-1 text-[11px] font-medium">
                    Photo Frame {photo ? `(${photo.fileName})` : "(belum unggah foto)"}
                  </span>
                ) : null}
              </div>
            </section>
          ) : null}

          {/* Step 4 & 5: Quantity + Total Harga */}
          <section className="space-y-4 border-t border-rose/80 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="eyebrow mb-1.5">Jumlah</p>
                <QuantityStepper
                  value={quantity}
                  max={maxQty}
                  onChange={(v) => {
                    setQuantity(v);
                    setFeedback(null);
                  }}
                />
              </div>

              <div className="text-right">
                <p className="eyebrow mb-1">Total Harga</p>
                <p className="font-mono text-2xl font-medium tracking-tight">
                  {formatRupiah(lineTotal)}
                </p>
                {addonPrice > 0 ? (
                  <p className="font-mono text-[10px] text-ink-soft">
                    ({formatRupiah(product.price)} + {formatRupiah(addonPrice)} frame) × {quantity}
                  </p>
                ) : null}
              </div>
            </div>

            {feedback ? (
              <div
                role="status"
                className={
                  feedback.type === "success"
                    ? "flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ink/20 bg-blush-soft px-4 py-3 text-xs font-medium text-ink"
                    : "rounded-2xl border border-brand/30 bg-brand/5 px-4 py-3 text-xs font-medium text-brand"
                }
              >
                <span>{feedback.message}</span>
                {feedback.type === "success" ? (
                  <Link href="/cart" className="font-bold underline underline-offset-4 hover:text-brand">
                    Lihat Keranjang →
                  </Link>
                ) : null}
              </div>
            ) : null}

            {/* Step 6: Add to Cart & Buy Now */}
            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                type="button"
                size="lg"
                disabled={!purchasable}
                onClick={tryAddToCart}
                arrow="+"
                className="w-full"
              >
                {purchasable ? "Tambah ke Keranjang" : "Stok Habis"}
              </Button>
              <Button
                type="button"
                variant="brand"
                size="lg"
                disabled={!purchasable}
                onClick={handleBuyNow}
                arrow="→"
                className="w-full"
              >
                Beli Sekarang
              </Button>
            </div>

            <p className="text-center text-[11px] text-ink-soft">
              ✦ Handmade made-to-order · Estimasi pengerjaan & pengiriman 2–5 hari kerja
            </p>
          </section>

          {/* Details Accordions */}
          <div className="divide-y divide-rose/80 border-y border-rose/80">
            <details open className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold">
                Detail produk
                <span className="text-base transition group-open:rotate-45">+</span>
              </summary>
              <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-ink-soft">
                {product.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </details>

            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold">
                Pengiriman & pre-order
                <span className="text-base transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                Setiap charm dirajut satu per satu sesuai kombinasi warna pilihanmu.{" "}
                {settings.shippingNote}
              </p>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}

