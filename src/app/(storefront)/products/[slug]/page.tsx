import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductConfigurator } from "@/components/product-detail/ProductConfigurator";
import {
  getCategories,
  getColorOptionsForProduct,
  getProductBySlug,
  getProducts,
  getStoreSettings,
} from "@/lib/services/catalog";

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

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

export default async function ProductDetailPage({
  params,
}: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [categories, colorOptions, settings] = await Promise.all([
    getCategories(),
    getColorOptionsForProduct(product),
    getStoreSettings(),
  ]);

  const category = categories.find((c) => c.id === product.categoryId);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-[5%] py-20 text-center font-mono text-xs text-ink-soft">
          Memuat detail produk...
        </div>
      }
    >
      <ProductConfigurator
        initialProduct={product}
        category={category}
        initialColorOptions={colorOptions}
        initialSettings={settings}
      />
    </Suspense>
  );
}

