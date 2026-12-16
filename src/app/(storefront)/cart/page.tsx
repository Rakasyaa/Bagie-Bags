import type { Metadata } from "next";
import { Suspense } from "react";
import { CartAndOrdersView } from "@/components/cart/CartAndOrdersView";
import { PageHero } from "@/components/ui/PageHero";
import {
  getCurrentCustomer,
  getCustomerOrders,
  isCustomerLiveAuthEnabled,
} from "@/lib/services/customer-auth";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Keranjang & Pesanan",
  description: "Kelola keranjang belanja dan pantau status pesanan Bagiee Bags milikmu.",
};

export default async function CartPage() {
  const liveMode = isSupabaseAdminConfigured();
  const liveAuth = isCustomerLiveAuthEnabled();
  const initialUser = liveAuth ? await getCurrentCustomer() : null;
  const initialOrders = initialUser ? await getCustomerOrders(initialUser.id) : [];

  return (
    <>
      <PageHero
        size="md"
        eyebrow="Your bag & orders"
        title={
          <>
            Keranjang &amp;
            <br />
            <em>pesananmu.</em>
          </>
        }
      />
      <Suspense
        fallback={
          <div className="py-20 text-center font-mono text-xs text-ink-soft">
            Memuat halaman keranjang...
          </div>
        }
      >
        <CartAndOrdersView
          liveMode={liveMode}
          liveAuth={liveAuth}
          initialUser={initialUser}
          initialOrders={initialOrders}
        />
      </Suspense>
    </>
  );
}
