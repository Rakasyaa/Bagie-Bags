import type { Metadata } from "next";
import { AdminPromotionsView } from "@/components/admin/AdminPromotionsView";
import { getAdminPromoCodes } from "@/lib/services/admin-data";
import { getActivePromotion, getProducts } from "@/lib/services/catalog";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Promotion Management",
};

export default async function AdminPromotionsPage() {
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
