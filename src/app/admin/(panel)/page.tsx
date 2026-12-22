import { Suspense } from "react";
import { AdminDashboardView } from "@/components/admin/AdminDashboardView";
import { AdminDashboardSkeleton } from "@/components/ui/AdminSkeletons";
import { getAdminCustomers, getAdminOrders } from "@/lib/services/admin-data";
import { getProducts } from "@/lib/services/catalog";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

async function AdminDashboardContent() {
  const [products, customers, orders] = await Promise.all([
    getProducts({ includeInactive: true }),
    getAdminCustomers(),
    // Dashboard hanya butuh ringkasan angka & daftar singkat, tidak perlu signed URL foto
    getAdminOrders({ includeSignedMedia: false }),
  ]);

  return (
    <AdminDashboardView
      initialProducts={products}
      initialCustomers={customers}
      initialOrders={orders}
      liveMode={isSupabaseAdminConfigured()}
    />
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
