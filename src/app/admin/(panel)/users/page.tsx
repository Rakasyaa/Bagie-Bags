import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminUsersView } from "@/components/admin/AdminUsersView";
import { AdminUsersSkeleton } from "@/components/ui/AdminSkeletons";
import { getAdminCustomers, getAdminOrders } from "@/lib/services/admin-data";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "User Management",
};

async function AdminUsersContent() {
  const [customers, orders] = await Promise.all([
    getAdminCustomers(),
    // Halaman pelanggan hanya menghitung total pesanan & belanja, tidak perlu signed URL foto
    getAdminOrders({ includeSignedMedia: false }),
  ]);

  return (
    <AdminUsersView
      initialCustomers={customers}
      initialOrders={orders}
      liveMode={isSupabaseAdminConfigured()}
    />
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<AdminUsersSkeleton />}>
      <AdminUsersContent />
    </Suspense>
  );
}
