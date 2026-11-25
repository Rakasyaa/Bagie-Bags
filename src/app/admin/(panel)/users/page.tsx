import type { Metadata } from "next";
import { AdminUsersView } from "@/components/admin/AdminUsersView";
import { getAdminCustomers, getAdminOrders } from "@/lib/services/admin-data";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "User Management",
};

export default async function AdminUsersPage() {
  const [customers, orders] = await Promise.all([getAdminCustomers(), getAdminOrders()]);
  return (
    <AdminUsersView
      initialCustomers={customers}
      initialOrders={orders}
      liveMode={isSupabaseAdminConfigured()}
    />
  );
}
