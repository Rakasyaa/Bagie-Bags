import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminProductsView } from "@/components/admin/AdminProductsView";
import { AdminProductsSkeleton } from "@/components/ui/AdminSkeletons";
import { getCategories, getOptionSets, getProducts } from "@/lib/services/catalog";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Product Management",
};

async function AdminProductsContent() {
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

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<AdminProductsSkeleton />}>
      <AdminProductsContent />
    </Suspense>
  );
}
