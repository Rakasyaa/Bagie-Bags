import type { Metadata } from "next";
import { AdminPromotionsView } from "@/components/admin/AdminPromotionsView";

export const metadata: Metadata = {
  title: "Promotion Management",
};

export default function AdminPromotionsPage() {
  return <AdminPromotionsView />;
}

