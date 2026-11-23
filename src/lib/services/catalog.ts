/**
 * Catalog service — satu-satunya pintu akses data katalog.
 *
 * Saat ini membaca mock data. Pada Phase 5, isi fungsi-fungsi ini diganti dengan
 * query Supabase (server-side) tanpa perlu mengubah komponen UI.
 */
import type {
  Category,
  ColorOption,
  HomePreviewItem,
  Product,
  Promotion,
  StoreSettings,
} from "@/types";
import { mockCategories } from "@/lib/data/mock/categories";
import { mockColorOptions } from "@/lib/data/mock/customization";
import { mockProducts } from "@/lib/data/mock/products";
import { mockHomePreview, mockPromotions, mockStoreSettings } from "@/lib/data/mock/content";

const byImageOrder = (p: Product): Product => ({
  ...p,
  images: [...p.images].sort((a, b) => a.sortOrder - b.sortOrder),
});

export async function getProducts(): Promise<Product[]> {
  return mockProducts.filter((p) => p.status === "active").map(byImageOrder);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const product = mockProducts.find((p) => p.slug === slug && p.status === "active");
  return product ? byImageOrder(product) : null;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  return mockProducts.filter((p) => ids.includes(p.id) && p.status === "active");
}

export async function getCategories(): Promise<Category[]> {
  return [...mockCategories].sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Opsi warna aktif untuk option set tertentu (urut sesuai sortOrder). */
export async function getColorOptions(setIds?: string[]): Promise<ColorOption[]> {
  return mockColorOptions
    .filter((o) => o.isActive && (!setIds || setIds.includes(o.setId)))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Opsi warna yang relevan untuk satu produk (berdasarkan slot konfigurasinya). */
export async function getColorOptionsForProduct(product: Product): Promise<ColorOption[]> {
  const setIds = [...new Set(product.customization.colorSlots.map((s) => s.optionSetId))];
  if (setIds.length === 0) return [];
  return getColorOptions(setIds);
}

export async function getStoreSettings(): Promise<StoreSettings> {
  return mockStoreSettings;
}

export interface HomePreviewEntry extends HomePreviewItem {
  product: Pick<Product, "slug" | "price" | "compareAtPrice"> | null;
}

export async function getHomePreview(): Promise<HomePreviewEntry[]> {
  const products = await getProducts();
  return mockHomePreview.map((item) => {
    const product = item.productSlug ? products.find((p) => p.slug === item.productSlug) : null;
    return {
      ...item,
      product: product
        ? { slug: product.slug, price: product.price, compareAtPrice: product.compareAtPrice }
        : null,
    };
  });
}

export async function getActivePromotion(
  placement: Promotion["placement"],
): Promise<Promotion | null> {
  return mockPromotions.find((p) => p.placement === placement && p.isActive) ?? null;
}

