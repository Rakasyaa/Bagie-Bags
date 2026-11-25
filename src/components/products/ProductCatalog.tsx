"use client";

import { useMemo, useState } from "react";
import type { Category, CollectionTag, Product } from "@/types";
import { ProductCard } from "./ProductCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { canPurchase, collectionLabel, getAvailability } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { useDemoState } from "@/lib/store/use-demo-state";

type SortKey = "newest" | "price-asc" | "price-desc" | "name-asc";

const COLLECTION_FILTERS: Array<{ value: "all" | CollectionTag; label: string }> = [
  { value: "all", label: "Semua Koleksi" },
  { value: "best-seller", label: collectionLabel["best-seller"] },
  { value: "new-arrival", label: collectionLabel["new-arrival"] },
  { value: "seasonal", label: collectionLabel["seasonal"] },
];

export function ProductCatalog({
  initialProducts,
  categories,
  liveMode = false,
}: {
  initialProducts: Product[];
  categories: Category[];
  liveMode?: boolean;
}) {
  const { products: demoProducts, hydrated } = useDemoState();
  const products = useMemo(() => {
    const source = liveMode ? initialProducts : hydrated ? demoProducts : initialProducts;
    return source.filter((p) => p.status === "active");
  }, [demoProducts, hydrated, initialProducts, liveMode]);

  const [categoryId, setCategoryId] = useState<string>("all");
  const [collection, setCollection] = useState<"all" | CollectionTag>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoryId !== "all" && p.categoryId !== categoryId) return false;
      if (collection !== "all" && !p.collections.includes(collection)) return false;
      if (onlyAvailable && !canPurchase(getAvailability(p))) return false;
      if (q) {
        const hay = `${p.name} ${p.tagline} ${p.description} ${p.collaboration ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sort) {
        case "price-asc":
          return a.price - b.price;
        case "price-desc":
          return b.price - a.price;
        case "name-asc":
          return a.name.localeCompare(b.name, "id");
        case "newest":
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [products, categoryId, collection, onlyAvailable, query, sort]);

  const hasActiveFilter =
    categoryId !== "all" || collection !== "all" || query.trim() !== "" || onlyAvailable;

  function resetFilters() {
    setCategoryId("all");
    setCollection("all");
    setQuery("");
    setOnlyAvailable(false);
  }

  return (
    <section className="bg-ivory px-[5%] pb-24 pt-10 md:pt-12">
      {/* Search, Sort & Availability Bar */}
      <div className="flex flex-col gap-4 border-b border-rose/80 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter kategori">
          <button
            type="button"
            role="tab"
            aria-selected={categoryId === "all"}
            onClick={() => setCategoryId("all")}
            className={cn(
              "rounded-full border px-4 py-2 font-mono text-[11px] transition",
              categoryId === "all"
                ? "border-ink bg-ink text-ivory"
                : "border-rose bg-transparent text-ink hover:border-ink",
            )}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={categoryId === cat.id}
              onClick={() => setCategoryId(cat.id)}
              className={cn(
                "rounded-full border px-4 py-2 font-mono text-[11px] transition",
                categoryId === cat.id
                  ? "border-ink bg-ink text-ivory"
                  : "border-rose bg-transparent text-ink hover:border-ink",
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-64">
            <label htmlFor="product-search" className="sr-only">
              Cari produk
            </label>
            <input
              id="product-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari charm, warna, kolaborasi..."
              className="w-full rounded-full border border-rose bg-cream px-4 py-2.5 text-xs placeholder:text-ink-soft/70 focus:border-ink focus:outline-none"
            />
          </div>

          <label className="sr-only" htmlFor="product-sort">
            Urutkan produk
          </label>
          <select
            id="product-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-full border border-rose bg-cream px-4 py-2.5 font-mono text-[11px] focus:border-ink focus:outline-none"
          >
            <option value="newest">Terbaru</option>
            <option value="price-asc">Harga: Terendah</option>
            <option value="price-desc">Harga: Tertinggi</option>
            <option value="name-asc">Nama: A – Z</option>
          </select>
        </div>
      </div>

      {/* Secondary bar: Collection pills + availability toggle + count */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {COLLECTION_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setCollection(item.value)}
              className={cn(
                "rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] transition",
                collection === item.value
                  ? "bg-blush font-medium text-ink"
                  : "text-ink-soft hover:bg-blush-soft hover:text-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-soft">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="size-3.5 accent-brand"
            />
            Hanya tersedia
          </label>
          <p className="font-mono text-[10px] tracking-[0.08em] text-ink-soft">
            {formatCount(filtered.length)} PRODUK
          </p>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        products.length === 0 ? (
          <EmptyState
            title="Belum ada produk di katalog."
            description="Database Supabase sudah terhubung dan masih kosong. Tambahkan produk pertamamu beserta fotonya melalui Admin Dashboard."
            action={
              <ButtonLink href="/admin/products" arrow="→">
                Buka Admin Products
              </ButtonLink>
            }
          />
        ) : (
          <EmptyState
            title="Charm belum ketemu."
            description="Coba ganti kata kunci pencarian atau reset filter untuk melihat seluruh koleksi Bagiee Bags."
            action={
              hasActiveFilter ? (
                <Button variant="outline" onClick={resetFilters}>
                  Reset Filter
                </Button>
              ) : undefined
            }
          />
        )
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              category={categoryMap.get(product.categoryId)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
