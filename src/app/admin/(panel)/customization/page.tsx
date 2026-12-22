import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminCustomizationView } from "@/components/admin/AdminCustomizationView";
import { AdminCustomizationSkeleton } from "@/components/ui/AdminSkeletons";
import {
  getColorOptions,
  getOptionSets,
  getProducts,
  getStoreSettings,
} from "@/lib/services/catalog";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customization Management",
};

async function AdminCustomizationContent() {
  const [optionSets, colorOptions, products, settings] = await Promise.all([
    getOptionSets(),
    getColorOptions(undefined, true),
    getProducts({ includeInactive: true }),
    getStoreSettings(),
  ]);

  return (
    <AdminCustomizationView
      initialOptionSets={optionSets}
      initialColorOptions={colorOptions}
      initialProducts={products}
      initialSettings={settings}
      liveMode={isSupabaseAdminConfigured()}
    />
  );
}

export default function AdminCustomizationPage() {
  return (
    <Suspense fallback={<AdminCustomizationSkeleton />}>
      <AdminCustomizationContent />
    </Suspense>
  );
}
