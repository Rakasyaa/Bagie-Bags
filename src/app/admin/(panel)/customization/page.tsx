import type { Metadata } from "next";
import { AdminCustomizationView } from "@/components/admin/AdminCustomizationView";

export const metadata: Metadata = {
  title: "Customization Management",
};

export default function AdminCustomizationPage() {
  return <AdminCustomizationView />;
}

