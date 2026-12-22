/**
 * Catalog service — satu-satunya pintu akses data katalog.
 *
 * Jika Supabase sudah dikonfigurasi (.env), semua fungsi membaca langsung
 * dari PostgreSQL Supabase. Data publik aktif di-cache menggunakan Next.js
 * Data Cache (`unstable_cache`) + deduplikasi per-render (`React.cache`)
 * agar navigasi storefront jauh lebih cepat, dan langsung di-invalidate
 * lewat `updateTag` saat Admin mengubah data.
 */
import { unstable_cache } from "next/cache";
import { cache } from "react";
import type {
  Category,
  CollectionTag,
  ColorOption,
  ColorSlotConfig,
  CustomizationOptionSet,
  HomePreviewItem,
  PhotoFrameMode,
  Product,
  ProductStatus,
  Promotion,
  SlotKey,
  StoreSettings,
} from "@/types";
import { mockCategories } from "@/lib/data/mock/categories";
import { mockColorOptions, mockOptionSets } from "@/lib/data/mock/customization";
import { mockProducts } from "@/lib/data/mock/products";
import { mockHomePreview, mockPromotions, mockStoreSettings } from "@/lib/data/mock/content";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export const CATALOG_CACHE_TAGS = {
  all: "catalog",
  products: "catalog-products",
  categories: "catalog-categories",
  colors: "catalog-colors",
  promotions: "catalog-promotions",
  settings: "catalog-settings",
  product: (slug: string) => `catalog-product:${slug}`,
} as const;

const CATALOG_REVALIDATE_SECONDS = 60;
const STATIC_CATALOG_REVALIDATE_SECONDS = 120;

interface DbProductImage {
  id: string;
  url: string;
  alt: string | null;
  sort_order: number;
}

interface DbProductCustomSlot {
  slot_key: string;
  slot_label: string;
  slot_hint: string | null;
  option_set_slug: string;
  is_required: boolean;
}

interface DbProductRow {
  id: string;
  category_id: string | null;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  details: unknown;
  price: number;
  compare_at_price: number | null;
  stock: number;
  allow_preorder: boolean;
  status: ProductStatus;
  collections: string[] | null;
  collaboration: string | null;
  is_featured: boolean;
  photo_frame_mode: PhotoFrameMode;
  created_at: string;
  product_images?: DbProductImage[] | null;
  product_customization_options?: DbProductCustomSlot[] | null;
}

const SLOT_ORDER: Record<SlotKey, number> = { A: 1, B: 2, C: 3 };

function mapDbProduct(row: DbProductRow): Product {
  const images = [...(row.product_images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt || row.name,
      sortOrder: img.sort_order,
    }));

  const colorSlots: ColorSlotConfig[] = [...(row.product_customization_options ?? [])]
    .filter((s): s is DbProductCustomSlot & { slot_key: SlotKey } =>
      s.slot_key === "A" || s.slot_key === "B" || s.slot_key === "C",
    )
    .sort((a, b) => SLOT_ORDER[a.slot_key] - SLOT_ORDER[b.slot_key])
    .map((s) => ({
      key: s.slot_key,
      label: s.slot_label,
      hint: s.slot_hint ?? undefined,
      optionSetId: s.option_set_slug,
      required: s.is_required,
    }));

  const details = Array.isArray(row.details)
    ? row.details.filter((d): d is string => typeof d === "string")
    : [];

  const collections = (row.collections ?? []).filter(
    (c): c is CollectionTag => c === "new-arrival" || c === "best-seller" || c === "seasonal",
  );

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline ?? "",
    description: row.description ?? "",
    details,
    price: row.price,
    compareAtPrice: row.compare_at_price,
    stock: row.stock,
    allowPreorder: row.allow_preorder,
    status: row.status,
    categoryId: row.category_id ?? "",
    collections,
    collaboration: row.collaboration,
    isFeatured: row.is_featured,
    images,
    customization: {
      colorSlots,
      photoFrame: row.photo_frame_mode,
    },
    createdAt: row.created_at,
    needsReview: false,
  };
}

function getReadClient(includeInactive = false) {
  if (includeInactive && isSupabaseAdminConfigured()) {
    return createSupabaseAdminClient();
  }
  return createSupabasePublicClient();
}

const byImageOrder = (p: Product): Product => ({
  ...p,
  images: [...p.images].sort((a, b) => a.sortOrder - b.sortOrder),
});

const PRODUCT_SELECT =
  "id, category_id, slug, name, tagline, description, details, price, compare_at_price, stock, allow_preorder, status, collections, collaboration, is_featured, photo_frame_mode, created_at, product_images(id, url, alt, sort_order), product_customization_options(slot_key, slot_label, slot_hint, option_set_slug, is_required)";

const getCachedActiveProducts = unstable_cache(
  async (): Promise<Product[]> => {
    const sb = createSupabasePublicClient();
    const { data, error } = await sb
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown as DbProductRow[]).map(mapDbProduct);
  },
  ["catalog-active-products"],
  {
    tags: [CATALOG_CACHE_TAGS.all, CATALOG_CACHE_TAGS.products],
    revalidate: CATALOG_REVALIDATE_SECONDS,
  },
);

const getActiveProductsDeduped = cache(async (): Promise<Product[]> => {
  try {
    return await getCachedActiveProducts();
  } catch {
    return [];
  }
});

export async function getProducts(options?: { includeInactive?: boolean }): Promise<Product[]> {
  const includeInactive = options?.includeInactive ?? false;
  if (!isSupabaseConfigured()) {
    return mockProducts
      .filter((p) => includeInactive || p.status === "active")
      .map(byImageOrder);
  }

  if (!includeInactive) {
    return getActiveProductsDeduped();
  }

  const sb = getReadClient(true);
  const { data, error } = await sb
    .from("products")
    .select(PRODUCT_SELECT)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return (data as unknown as DbProductRow[]).map(mapDbProduct);
}

export const getProductBySlug = cache(async (slug: string): Promise<Product | null> => {
  if (!isSupabaseConfigured()) {
    const product = mockProducts.find((p) => p.slug === slug && p.status === "active");
    return product ? byImageOrder(product) : null;
  }

  const cachedFetch = unstable_cache(
    async (): Promise<Product | null> => {
      const sb = createSupabasePublicClient();
      const { data, error } = await sb
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("slug", slug)
        .eq("status", "active")
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!data) return null;
      return mapDbProduct(data as unknown as DbProductRow);
    },
    ["catalog-product-by-slug", slug],
    {
      tags: [CATALOG_CACHE_TAGS.all, CATALOG_CACHE_TAGS.products, CATALOG_CACHE_TAGS.product(slug)],
      revalidate: CATALOG_REVALIDATE_SECONDS,
    },
  );

  try {
    return await cachedFetch();
  } catch {
    return null;
  }
});

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  if (!isSupabaseConfigured()) {
    return mockProducts.filter((p) => ids.includes(p.id) && p.status === "active");
  }

  const sb = getReadClient(true);
  const { data, error } = await sb
    .from("products")
    .select(PRODUCT_SELECT)
    .in("id", ids)
    .eq("status", "active");

  if (error || !data) return [];
  return (data as unknown as DbProductRow[]).map(mapDbProduct);
}

const getCachedCategories = unstable_cache(
  async (): Promise<Category[]> => {
    const sb = createSupabasePublicClient();
    const { data, error } = await sb
      .from("categories")
      .select("id, slug, name, description, sort_order")
      .order("sort_order", { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description ?? "",
      sortOrder: c.sort_order,
    }));
  },
  ["catalog-categories"],
  {
    tags: [CATALOG_CACHE_TAGS.all, CATALOG_CACHE_TAGS.categories],
    revalidate: STATIC_CATALOG_REVALIDATE_SECONDS,
  },
);

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!isSupabaseConfigured()) {
    return [...mockCategories].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  try {
    return await getCachedCategories();
  } catch {
    return [];
  }
});

export async function getOptionSets(): Promise<CustomizationOptionSet[]> {
  if (!isSupabaseConfigured()) {
    return mockOptionSets;
  }

  const sb = getReadClient(true);
  const { data, error } = await sb
    .from("customization_options")
    .select("set_slug, set_name");

  if (error || !data || data.length === 0) {
    return [
      {
        id: "bagiee-yarn",
        slug: "bagiee-yarn",
        name: "Benang Bagiee",
        description: "Warna benang katun macrame untuk produk Bagiee.",
        isActive: true,
      },
      {
        id: "crafty-crap",
        slug: "crafty-crap",
        name: "Katalog Crafty Crap",
        description: "Pilihan warna khusus koleksi kolaborasi Crafty Crap.",
        isActive: true,
      },
    ];
  }

  const map = new Map<string, CustomizationOptionSet>();
  for (const row of data) {
    if (!map.has(row.set_slug)) {
      map.set(row.set_slug, {
        id: row.set_slug,
        slug: row.set_slug,
        name: row.set_name,
        description: "",
        isActive: true,
      });
    }
  }
  return Array.from(map.values());
}

const getCachedActiveColorsByKey = cache(async (cacheKey: string): Promise<ColorOption[]> => {
  const setIds = cacheKey === "all" ? undefined : cacheKey.split(",");
  const cachedFetch = unstable_cache(
    async (): Promise<ColorOption[]> => {
      const sb = createSupabasePublicClient();
      let query = sb
        .from("customization_options")
        .select("id, set_slug, name, hex, image_url, is_active, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (setIds && setIds.length > 0) {
        query = query.in("set_slug", setIds);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);

      return (data ?? []).map((o) => ({
        id: o.id,
        setId: o.set_slug,
        name: o.name,
        hex: o.hex,
        imageUrl: o.image_url,
        isActive: o.is_active,
        sortOrder: o.sort_order,
      }));
    },
    ["catalog-colors", cacheKey],
    {
      tags: [CATALOG_CACHE_TAGS.all, CATALOG_CACHE_TAGS.colors],
      revalidate: STATIC_CATALOG_REVALIDATE_SECONDS,
    },
  );

  try {
    return await cachedFetch();
  } catch {
    return [];
  }
});

/** Opsi warna aktif (atau semua jika includeInactive) untuk option set tertentu. */
export async function getColorOptions(
  setIds?: string[],
  includeInactive = false,
): Promise<ColorOption[]> {
  if (!isSupabaseConfigured()) {
    return mockColorOptions
      .filter((o) => (includeInactive || o.isActive) && (!setIds || setIds.includes(o.setId)))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  if (!includeInactive) {
    const normalized = setIds && setIds.length > 0 ? [...new Set(setIds)].sort().join(",") : "all";
    return getCachedActiveColorsByKey(normalized);
  }

  const sb = getReadClient(true);
  let query = sb
    .from("customization_options")
    .select("id, set_slug, name, hex, image_url, is_active, sort_order")
    .order("sort_order", { ascending: true });

  if (setIds && setIds.length > 0) {
    query = query.in("set_slug", setIds);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return data.map((o) => ({
    id: o.id,
    setId: o.set_slug,
    name: o.name,
    hex: o.hex,
    imageUrl: o.image_url,
    isActive: o.is_active,
    sortOrder: o.sort_order,
  }));
}

/** Opsi warna yang relevan untuk satu produk (berdasarkan slot konfigurasinya). */
export async function getColorOptionsForProduct(product: Product): Promise<ColorOption[]> {
  const setIds = [...new Set(product.customization.colorSlots.map((s) => s.optionSetId))];
  if (setIds.length === 0) return [];
  return getColorOptions(setIds);
}

const getCachedStoreSettings = unstable_cache(
  async (): Promise<StoreSettings> => {
    const sb = createSupabasePublicClient();
    const { data, error } = await sb
      .from("promotions")
      .select("payload")
      .eq("placement", "store-settings")
      .eq("is_active", true)
      .maybeSingle();

    if (error) throw new Error(error.message);

    const payload = (data?.payload ?? {}) as { photoFrameAddonPrice?: number };
    return {
      ...mockStoreSettings,
      photoFrameAddonPrice:
        typeof payload.photoFrameAddonPrice === "number"
          ? payload.photoFrameAddonPrice
          : mockStoreSettings.photoFrameAddonPrice,
    };
  },
  ["catalog-store-settings"],
  {
    tags: [CATALOG_CACHE_TAGS.all, CATALOG_CACHE_TAGS.settings],
    revalidate: STATIC_CATALOG_REVALIDATE_SECONDS,
  },
);

export const getStoreSettings = cache(async (): Promise<StoreSettings> => {
  if (!isSupabaseConfigured()) {
    return mockStoreSettings;
  }

  try {
    return await getCachedStoreSettings();
  } catch {
    return mockStoreSettings;
  }
});

export interface HomePreviewEntry extends HomePreviewItem {
  product: Pick<Product, "slug" | "price" | "compareAtPrice"> | null;
}

const PREVIEW_SLUGS = mockHomePreview
  .map((item) => item.productSlug)
  .filter((slug): slug is string => Boolean(slug));

const getCachedHomePreviewPrices = unstable_cache(
  async (): Promise<Array<Pick<Product, "slug" | "price" | "compareAtPrice">>> => {
    if (PREVIEW_SLUGS.length === 0) return [];
    const sb = createSupabasePublicClient();
    const { data, error } = await sb
      .from("products")
      .select("slug, price, compare_at_price")
      .in("slug", PREVIEW_SLUGS)
      .eq("status", "active");

    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      slug: row.slug,
      price: row.price,
      compareAtPrice: row.compare_at_price,
    }));
  },
  ["catalog-home-preview-prices"],
  {
    tags: [CATALOG_CACHE_TAGS.all, CATALOG_CACHE_TAGS.products],
    revalidate: CATALOG_REVALIDATE_SECONDS,
  },
);

export const getHomePreview = cache(async (): Promise<HomePreviewEntry[]> => {
  let priceList: Array<Pick<Product, "slug" | "price" | "compareAtPrice">> = [];

  if (!isSupabaseConfigured()) {
    priceList = mockProducts
      .filter((p) => p.status === "active")
      .map((p) => ({ slug: p.slug, price: p.price, compareAtPrice: p.compareAtPrice }));
  } else {
    try {
      priceList = await getCachedHomePreviewPrices();
    } catch {
      priceList = [];
    }
  }

  const bySlug = new Map(priceList.map((p) => [p.slug, p]));
  return mockHomePreview.map((item) => {
    const product = item.productSlug ? (bySlug.get(item.productSlug) ?? null) : null;
    return {
      ...item,
      product,
    };
  });
});

function mapPromotionRow(data: { id: string; payload: unknown; is_active: boolean }): Promotion {
  const p = (data.payload ?? {}) as Partial<Promotion>;
  return {
    id: data.id,
    placement: "home-banner",
    eyebrow: p.eyebrow ?? "Limited drop",
    titleLines: Array.isArray(p.titleLines) ? p.titleLines : ["Spooky, but", "make it"],
    titleEmphasis: p.titleEmphasis ?? "cute.",
    ctaLabel: p.ctaLabel ?? "Jelajahi koleksi",
    ctaHref: p.ctaHref ?? "/products",
    decoration: p.decoration ?? "10/31",
    isActive: data.is_active,
  };
}

const getCachedActivePromotionByPlacement = cache(
  async (placement: Promotion["placement"]): Promise<Promotion | null> => {
    const cachedFetch = unstable_cache(
      async (): Promise<Promotion | null> => {
        const sb = createSupabasePublicClient();
        const { data, error } = await sb
          .from("promotions")
          .select("id, placement, payload, is_active")
          .eq("placement", placement)
          .eq("is_active", true)
          .maybeSingle();

        if (error) throw new Error(error.message);
        if (!data) return null;
        return mapPromotionRow(data);
      },
      ["catalog-promotion", placement],
      {
        tags: [CATALOG_CACHE_TAGS.all, CATALOG_CACHE_TAGS.promotions],
        revalidate: STATIC_CATALOG_REVALIDATE_SECONDS,
      },
    );

    try {
      return await cachedFetch();
    } catch {
      return null;
    }
  },
);

export async function getActivePromotion(
  placement: Promotion["placement"],
  includeInactive = false,
): Promise<Promotion | null> {
  if (!isSupabaseConfigured()) {
    return mockPromotions.find((p) => p.placement === placement && (includeInactive || p.isActive)) ?? null;
  }

  if (!includeInactive) {
    return getCachedActivePromotionByPlacement(placement);
  }

  const sb = getReadClient(true);
  const { data } = await sb
    .from("promotions")
    .select("id, placement, payload, is_active")
    .eq("placement", placement)
    .maybeSingle();
  if (!data) return null;

  return mapPromotionRow(data);
}
