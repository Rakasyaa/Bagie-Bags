import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPromotionsView } from "@/components/admin/AdminPromotionsView";
import { AdminPromotionsSkeleton } from "@/components/ui/AdminSkeletons";
import { getAdminPromoCodes } from "@/lib/services/admin-data";
import { getActivePromotion, getProducts } from "@/lib/services/catalog";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Promotion Management",
};

async function AdminPromotionsContent() {
  const [banner, promoCodes, products] = await Promise.all([
    getActivePromotion("home-banner", true),
    getAdminPromoCodes(),
    getProducts({ includeInactive: true }),
  ]);

  return (
    <AdminPromotionsView
      initialBanner={banner}
      initialPromoCodes={promoCodes}
      initialProducts={products}
      liveMode={isSupabaseAdminConfigured()}
    />
  );
}

export default function AdminPromotionsPage() {
  return (
    <Suspense fallback={<AdminPromotionsSkeleton />}>
      <AdminPromotionsContent />
    </Suspense>
  );
}
