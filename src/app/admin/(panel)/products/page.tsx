import type { Metadata } from "next";
import { AdminProductsView } from "@/components/admin/AdminProductsView";
import { getCategories } from "@/lib/services/catalog";

export const metadata: Metadata = {
  title: "Product Management",
};

export default async function AdminProductsPage() {
  const categories = await getCategories();
  return <AdminProductsView categories={categories} />;
}

