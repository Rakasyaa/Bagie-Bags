import type { Metadata } from "next";
import { Suspense } from "react";
import type { CustomerProfile, OrderRecord } from "@/types";
import { CartAndOrdersView } from "@/components/cart/CartAndOrdersView";
import { PageHero } from "@/components/ui/PageHero";
import { CartPageSkeleton } from "@/components/ui/Skeletons";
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

export interface CartAccountPayload {
  user: CustomerProfile | null;
  orders: OrderRecord[];
}

async function loadCartAccountData(liveAuth: boolean): Promise<CartAccountPayload> {
  if (!liveAuth) return { user: null, orders: [] };
  try {
    const user = await getCurrentCustomer();
    const orders = user ? await getCustomerOrders(user.id) : [];
    return { user, orders };
  } catch {
    return { user: null, orders: [] };
  }
}

export default function CartPage() {
  const liveMode = isSupabaseAdminConfigured();
  const liveAuth = isCustomerLiveAuthEnabled();
  // Mulai fetch akun & pesanan di server tanpa memblokir tampilan Keranjang Belanja
  const accountDataPromise = loadCartAccountData(liveAuth);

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
      <Suspense fallback={<CartPageSkeleton />}>
        <CartAndOrdersView
          liveMode={liveMode}
          liveAuth={liveAuth}
          accountDataPromise={accountDataPromise}
        />
      </Suspense>
    </>
  );
}
