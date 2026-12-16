import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { PageHero } from "@/components/ui/PageHero";
import {
  getCurrentCustomer,
  isCustomerLiveAuthEnabled,
} from "@/lib/services/customer-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Selesaikan pesanan bag charm handmade Bagiee Bags.",
};

export default async function CheckoutPage() {
  const liveMode = isCustomerLiveAuthEnabled();
  const initialUser = liveMode ? await getCurrentCustomer() : null;

  return (
    <>
      <PageHero
        size="md"
        eyebrow="Checkout"
        title={
          <>
            Selesaikan
            <br />
            <em>pesananmu.</em>
          </>
        }
      />
      <CheckoutView liveMode={liveMode} initialUser={initialUser} />
    </>
  );
}

