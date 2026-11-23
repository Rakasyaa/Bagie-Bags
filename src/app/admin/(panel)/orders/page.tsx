import type { Metadata } from "next";
import { AdminOrdersView } from "@/components/admin/AdminOrdersView";

export const metadata: Metadata = {
  title: "Order Management",
};

export default function AdminOrdersPage() {
  return <AdminOrdersView />;
}

