import type { Metadata } from "next";
import { ProductCatalog } from "@/components/products/ProductCatalog";
import { PageHero } from "@/components/ui/PageHero";
import { getCategories, getProducts } from "@/lib/services/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Produk",
  description: "Jelajahi seluruh koleksi handmade bag charm Bagiee Bags dan kolaborasi Crafty Crap.",
};

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);

  return (
    <>
      <PageHero
        eyebrow="Bagiee Store / Catalog"
        title={
          <>
            All <em>charms.</em>
          </>
        }
        description={
          <p>
            Your bag, your story. Pilih charm favoritmu, padukan warna benang sesuai mood, dan
            tambahkan photo frame agar makin personal.
          </p>
        }
      />
      <ProductCatalog
        initialProducts={products}
        categories={categories}
        liveMode={isSupabaseConfigured()}
      />
    </>
  );
}
