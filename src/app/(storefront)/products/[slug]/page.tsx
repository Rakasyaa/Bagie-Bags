import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductConfigurator } from "@/components/product-detail/ProductConfigurator";
import { ProductDetailSkeleton } from "@/components/ui/Skeletons";
import {
  getCategories,
  getColorOptionsForProduct,
  getProductBySlug,
  getStoreSettings,
} from "@/lib/services/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produk Tidak Ditemukan" };
  return {
    title: product.name,
    description: product.description,
  };
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, categories, settings] = await Promise.all([
    getProductBySlug(slug),
    getCategories(),
    getStoreSettings(),
  ]);

  if (!product) notFound();

  const colorOptions = await getColorOptionsForProduct(product);
  const category = categories.find((c) => c.id === product.categoryId);

  return (
    <ProductConfigurator
      initialProduct={product}
      category={category}
      initialColorOptions={colorOptions}
      initialSettings={settings}
      liveMode={isSupabaseConfigured()}
    />
  );
}

export default function ProductDetailPage({
  params,
}: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
