import type { Metadata } from "next";
import { AdminProductsView } from "@/components/admin/AdminProductsView";
import { getCategories, getOptionSets, getProducts } from "@/lib/services/catalog";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Product Management",
};

export default async function AdminProductsPage() {
  const [products, categories, optionSets] = await Promise.all([
    getProducts({ includeInactive: true }),
    getCategories(),
    getOptionSets(),
  ]);

  return (
    <AdminProductsView
      initialProducts={products}
      categories={categories}
      optionSets={optionSets}
      liveMode={isSupabaseAdminConfigured()}
    />
  );
}
