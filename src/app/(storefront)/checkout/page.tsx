import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { PageHero } from "@/components/ui/PageHero";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Selesaikan pesanan bag charm handmade Bagiee Bags.",
};

export default function CheckoutPage() {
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
      <CheckoutView />
    </>
  );
}

