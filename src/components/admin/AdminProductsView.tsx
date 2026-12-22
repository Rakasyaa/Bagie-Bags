"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import type {
  Category,
  CollectionTag,
  CustomizationOptionSet,
  PhotoFrameMode,
  Product,
  ProductImage,
  ProductStatus,
} from "@/types";
import {
  deleteProductAction,
  saveProductAction,
  toggleProductStatusAction,
  uploadAdminImageAction,
} from "@/app/admin/(panel)/actions";
import { AdminSavingToast } from "@/components/admin/AdminSavingToast";
import { Button } from "@/components/ui/Button";
import { ProductImage as ProductThumb } from "@/components/ui/ProductImage";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { availabilityLabel, collectionLabel, getAvailability } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { preparePhoto } from "@/lib/images/prepare-photo";
import { demoActions } from "@/lib/store/demo-store";
import { useDemoState } from "@/lib/store/use-demo-state";

const ALL_COLLECTIONS: CollectionTag[] = ["best-seller", "new-arrival", "seasonal"];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function createEmptyProduct(defaultCategoryId: string, defaultOptionSetId: string): Product {
  return {
    id: `prd-${Date.now().toString(36)}`,
    slug: "",
    name: "",
    tagline: "",
    description: "",
    details: ["100% handmade macrame dari benang katun"],
    price: 15000,
    compareAtPrice: null,
    stock: 10,
    allowPreorder: true,
    status: "active",
    categoryId: defaultCategoryId,
    collections: ["new-arrival"],
    collaboration: null,
    isFeatured: false,
    images: [],
    customization: {
      colorSlots: [
        { key: "A", label: "Warna A", optionSetId: defaultOptionSetId, required: true },
        { key: "B", label: "Warna B", optionSetId: defaultOptionSetId, required: true },
        { key: "C", label: "Warna C", optionSetId: defaultOptionSetId, required: true },
      ],
      photoFrame: "optional",
    },
    createdAt: new Date().toISOString(),
    needsReview: false,
  };
}

export function AdminProductsView({
  initialProducts = [],
  categories,
  optionSets = [],
  liveMode = false,
}: {
  initialProducts?: Product[];
  categories: Category[];
  optionSets?: CustomizationOptionSet[];
  liveMode?: boolean;
}) {
  const router = useRouter();
  const demo = useDemoState();
  const ready = liveMode || demo.hydrated;
  const products = liveMode ? initialProducts : demo.products;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProductStatus>("all");
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pageNotice, setPageNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, startSave] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const defaultOptionSet = optionSets[0]?.id ?? "bagiee-yarn";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (q && !`${p.name} ${p.slug} ${p.tagline}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, search, statusFilter]);

  function openNew() {
    setFormError(null);
    setPageNotice(null);
    setIsNew(true);
    setEditing(createEmptyProduct(categories[0]?.id ?? "", defaultOptionSet));
  }

  function openEdit(product: Product) {
    setFormError(null);
    setPageNotice(null);
    setIsNew(false);
    setEditing({
      ...product,
      images: [...product.images],
      collections: [...product.collections],
      customization: {
        ...product.customization,
        colorSlots: [...product.customization.colorSlots],
      },
    });
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    setFormError(null);

    if (liveMode) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "product");
      const res = await uploadAdminImageAction(fd);
      setUploading(false);
      if (!res.ok || !res.data) {
        setFormError(!res.ok ? res.error : "Gagal mengunggah gambar.");
        return;
      }
      const newImg: ProductImage = {
        id: `img-${Date.now().toString(36)}`,
        url: res.data.url,
        alt: editing.name || file.name,
        sortOrder: editing.images.length + 1,
      };
      setEditing({ ...editing, images: [...editing.images, newImg] });
    } else {
      const res = await preparePhoto(file, {
        maxBytes: 5 * 1024 * 1024,
        acceptedTypes: ["image/jpeg", "image/png", "image/webp"],
      });
      setUploading(false);
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      const newImg: ProductImage = {
        id: `img-${Date.now().toString(36)}`,
        url: res.photo.previewDataUrl,
        alt: editing.name || res.photo.fileName,
        sortOrder: editing.images.length + 1,
      };
      setEditing({ ...editing, images: [...editing.images, newImg] });
    }

    if (fileRef.current) fileRef.current.value = "";
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setFormError(null);

    const cleanName = editing.name.trim();
    const cleanSlug = slugify(editing.slug || cleanName);
    if (cleanName.length < 2) {
      setFormError("Nama produk minimal 2 karakter.");
      return;
    }
    if (!cleanSlug) {
      setFormError("Slug produk wajib diisi.");
      return;
    }
    if (products.some((p) => p.slug === cleanSlug && p.id !== editing.id)) {
      setFormError("Slug sudah digunakan produk lain.");
      return;
    }

    const payload: Product = {
      ...editing,
      name: cleanName,
      slug: cleanSlug,
      tagline: editing.tagline.trim(),
      description: editing.description.trim(),
      needsReview: false,
    };

    if (!liveMode) {
      demoActions.upsertProduct(payload);
      setEditing(null);
      return;
    }

    startSave(async () => {
      const res = await saveProductAction(payload, isNew);
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      setEditing(null);
      setPageNotice(`Produk "${cleanName}" berhasil disimpan ke Supabase!`);
      router.refresh();
    });
  }

  function handleToggleStatus(p: Product) {
    const next: ProductStatus = p.status === "active" ? "archived" : "active";
    if (!liveMode) {
      demoActions.upsertProduct({ ...p, status: next });
      return;
    }
    startSave(async () => {
      await toggleProductStatusAction(p.id, next, p.slug);
      router.refresh();
    });
  }

  function handleDelete(p: Product) {
    if (!window.confirm(`Hapus produk "${p.name}" secara permanen?`)) return;
    if (!liveMode) {
      demoActions.deleteProduct(p.id);
      return;
    }
    startSave(async () => {
      await deleteProductAction(p.id, p.slug);
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow className="mb-1">Product Management</Eyebrow>
          <h1 className="display text-[clamp(32px,4vw,48px)]">
            Kelola <em>Produk.</em>
          </h1>
        </div>
        <Button type="button" onClick={openNew} arrow="+">
          Tambah Produk
        </Button>
      </header>

      {pageNotice ? (
        <p role="status" className="rounded-2xl border border-ink/20 bg-blush-soft px-4 py-3 text-xs font-medium">
          ✦ {pageNotice}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 rounded-2xl border border-rose bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau slug produk..."
          className="w-full rounded-full border border-rose bg-cream px-4 py-2 text-xs focus:border-ink focus:outline-none sm:w-72"
        />
        <div className="flex flex-wrap gap-1.5">
          {(["all", "active", "draft", "archived"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={cn(
                "rounded-full px-3 py-1.5 font-mono text-[10px] uppercase transition",
                statusFilter === s
                  ? "bg-ink text-ivory"
                  : "border border-rose bg-cream text-ink hover:border-ink",
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {!ready ? (
        <p className="py-12 font-mono text-xs text-ink-soft">Memuat katalog admin...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-[1.5rem] border border-rose bg-ivory p-12 text-center">
          <p className="text-base font-bold">Belum ada produk.</p>
          <p className="mt-1 text-xs text-ink-soft">
            Klik tombol <strong>Tambah Produk +</strong> di atas untuk mengunggah produk pertamamu ke
            Supabase.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[1.5rem] border border-rose bg-ivory">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-rose/80 bg-cream/60 font-mono text-[10px] uppercase text-ink-soft">
                <th className="px-4 py-3.5">Produk</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5">Harga</th>
                <th className="px-4 py-3.5">Stok</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose/50">
              {filtered.map((p) => {
                const avail = getAvailability(p);
                return (
                  <tr key={p.id} className="hover:bg-cream/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-blush">
                          <ProductThumb
                            src={p.images[0]?.url}
                            alt={p.name}
                            name={p.name}
                            sizes="48px"
                            className="h-full w-full"
                          />
                        </div>
                        <div>
                          <p className="font-bold">
                            {p.name}{" "}
                            {p.isFeatured ? (
                              <span className="ml-1 rounded bg-blush px-1.5 py-0.5 font-mono text-[9px]">
                                FEATURED
                              </span>
                            ) : null}
                          </p>
                          <a
                            href={`/products/${p.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-[10px] text-ink-soft hover:text-brand hover:underline"
                          >
                            /products/{p.slug} ↗
                          </a>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {categoryMap.get(p.categoryId)?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold">{formatRupiah(p.price)}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono">{p.stock}</span>
                      <span className="ml-2 text-[10px] text-ink-soft">
                        ({availabilityLabel[avail]})
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          p.status === "active"
                            ? "blush"
                            : p.status === "draft"
                              ? "muted"
                              : "brand"
                        }
                      >
                        {p.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-3">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="font-bold underline underline-offset-4 hover:text-brand"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleStatus(p)}
                          className="text-ink-soft hover:text-ink"
                        >
                          {p.status === "active" ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDelete(p)}
                          className="text-brand hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
        >
          <form
            onSubmit={handleSave}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[1.75rem] border border-rose bg-cream p-6 shadow-2xl md:p-8"
          >
            <div className="flex items-center justify-between border-b border-rose/70 pb-4">
              <div>
                <Eyebrow className="mb-1">{isNew ? "Tambah Produk" : "Edit Produk"}</Eyebrow>
                <h2 className="text-2xl font-bold tracking-[-0.04em]">
                  {editing.name || "Produk Baru"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="grid size-9 place-items-center rounded-full border border-rose bg-ivory text-sm"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold">Product Name *</label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      name: e.target.value,
                      slug: isNew ? slugify(e.target.value) : editing.slug,
                    })
                  }
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">Slug *</label>
                <input
                  type="text"
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 font-mono text-xs focus:border-ink focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">Tagline Singkat</label>
                <input
                  type="text"
                  value={editing.tagline}
                  onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">Description</label>
                <textarea
                  rows={3}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">Price (Rp) *</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={editing.price}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 font-mono text-xs focus:border-ink focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">Harga Coret (opsional)</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={editing.compareAtPrice ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      compareAtPrice: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 font-mono text-xs focus:border-ink focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">Stock *</label>
                <input
                  type="number"
                  min={0}
                  value={editing.stock}
                  onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 font-mono text-xs focus:border-ink focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">Category</label>
                <select
                  value={editing.categoryId}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">Katalog Warna (Slot A/B/C)</label>
                <select
                  value={editing.customization.colorSlots[0]?.optionSetId ?? "none"}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEditing({
                      ...editing,
                      customization: {
                        ...editing.customization,
                        colorSlots:
                          val === "none"
                            ? []
                            : (["A", "B", "C"] as const).map((key) => ({
                                key,
                                label: `Warna ${key}`,
                                optionSetId: val,
                                required: true,
                              })),
                      },
                    });
                  }}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                >
                  <option value="none">Tanpa pilihan warna</option>
                  {optionSets.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">Mode Photo Frame</label>
                <select
                  value={editing.customization.photoFrame}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      customization: {
                        ...editing.customization,
                        photoFrame: e.target.value as PhotoFrameMode,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                >
                  <option value="none">Tidak tersedia</option>
                  <option value="optional">Opsional (+Add-on)</option>
                  <option value="required">Wajib upload foto (Standalone)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">Status Produk</label>
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as ProductStatus })
                  }
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                >
                  <option value="active">Active (Tampil di Toko)</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived (Nonaktif)</option>
                </select>
              </div>

              <div className="flex flex-col justify-center gap-2 pt-2">
                <label className="inline-flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={editing.allowPreorder}
                    onChange={(e) => setEditing({ ...editing, allowPreorder: e.target.checked })}
                    className="accent-brand"
                  />
                  Izinkan Pre-order saat stok 0
                </label>
                <label className="inline-flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={editing.isFeatured}
                    onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
                    className="accent-brand"
                  />
                  Featured Product (Produk Unggulan)
                </label>
              </div>

              <div className="sm:col-span-2">
                <p className="mb-1.5 text-xs font-bold">Collection Tags</p>
                <div className="flex flex-wrap gap-2">
                  {ALL_COLLECTIONS.map((tag) => {
                    const checked = editing.collections.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            collections: checked
                              ? editing.collections.filter((t) => t !== tag)
                              : [...editing.collections, tag],
                          })
                        }
                        className={cn(
                          "rounded-full border px-3 py-1 font-mono text-[10px] transition",
                          checked
                            ? "border-ink bg-ink text-ivory"
                            : "border-rose bg-ivory text-ink",
                        )}
                      >
                        {collectionLabel[tag]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-bold">Product Images</label>
                  <span className="font-mono text-[10px] text-ink-soft">
                    {liveMode
                      ? "Upload langsung ke Supabase Storage (product-images)"
                      : "Preview lokal"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-3">
                  {editing.images.map((img) => (
                    <div
                      key={img.id}
                      className="group relative size-20 overflow-hidden rounded-xl border border-rose bg-blush"
                    >
                      <Image
                        src={img.url}
                        alt={img.alt}
                        fill
                        unoptimized={img.url.startsWith("data:")}
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            images: editing.images.filter((x) => x.id !== img.id),
                          })
                        }
                        aria-label="Hapus foto"
                        className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-ink/80 text-[10px] text-white"
                      >
                        ✕
                      </button>
                    </div>
                  ))}

                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className="flex size-20 flex-col items-center justify-center rounded-xl border border-dashed border-rose bg-ivory text-center text-[10px] font-bold text-ink-soft transition hover:border-ink hover:text-ink"
                  >
                    <span className="text-lg">+</span>
                    <span>{uploading ? "Uploading..." : "Upload"}</span>
                  </button>
                </div>
              </div>
            </div>

            {formError ? (
              <p role="alert" className="mt-4 rounded-xl bg-brand/5 px-3.5 py-2 text-xs text-brand">
                {formError}
              </p>
            ) : null}

            <div className="mt-6 flex justify-end gap-3 border-t border-rose/60 pt-4">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving || uploading}>
                {saving ? "Menyimpan..." : "Simpan Produk"}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      <AdminSavingToast
        pending={saving || uploading}
        pendingLabel={uploading ? "Mengunggah foto produk..." : "Menyimpan perubahan produk..."}
      />
    </div>
  );
}
