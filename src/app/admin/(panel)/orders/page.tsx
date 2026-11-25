import type { Metadata } from "next";
import { AdminOrdersView } from "@/components/admin/AdminOrdersView";
import { getAdminOrders } from "@/lib/services/admin-data";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Management",
};

export default async function AdminOrdersPage() {
  const orders = await getAdminOrders();
  return <AdminOrdersView initialOrders={orders} liveMode={isSupabaseAdminConfigured()} />;
}
