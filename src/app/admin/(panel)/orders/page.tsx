import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminOrdersView } from "@/components/admin/AdminOrdersView";
import { AdminOrdersSkeleton } from "@/components/ui/AdminSkeletons";
import { getAdminOrders } from "@/lib/services/admin-data";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Management",
};

async function AdminOrdersContent() {
  const orders = await getAdminOrders({ includeSignedMedia: true });
  return <AdminOrdersView initialOrders={orders} liveMode={isSupabaseAdminConfigured()} />;
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminOrdersSkeleton />}>
      <AdminOrdersContent />
    </Suspense>
  );
}
