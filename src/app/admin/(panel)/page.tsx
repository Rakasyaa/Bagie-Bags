import { AdminDashboardView } from "@/components/admin/AdminDashboardView";
import { getAdminCustomers, getAdminOrders } from "@/lib/services/admin-data";
import { getProducts } from "@/lib/services/catalog";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [products, customers, orders] = await Promise.all([
    getProducts({ includeInactive: true }),
    getAdminCustomers(),
    getAdminOrders(),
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
