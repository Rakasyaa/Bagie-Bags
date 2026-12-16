import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountView } from "@/components/account/AccountView";
import { PageHero } from "@/components/ui/PageHero";
import {
  getCurrentCustomer,
  getCustomerOrderCount,
  isCustomerLiveAuthEnabled,
} from "@/lib/services/customer-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Akun Saya",
  description: "Masuk, daftar akun, dan kelola profil serta alamat pengiriman Bagiee Bags.",
};

export default async function AccountPage() {
  const liveMode = isCustomerLiveAuthEnabled();
  const initialUser = liveMode ? await getCurrentCustomer() : null;
  const initialOrderCount = initialUser ? await getCustomerOrderCount(initialUser.id) : 0;

  return (
    <>
      <PageHero
        size="md"
        eyebrow="My account"
        title={
          <>
            Halo,
            <br />
            <em>Bagiee friend.</em>
          </>
        }
      />
      <Suspense
        fallback={
          <div className="py-24 text-center font-mono text-xs text-ink-soft">
            Memuat akun...
          </div>
        }
      >
        <AccountView
          liveMode={liveMode}
          initialUser={initialUser}
          initialOrderCount={initialOrderCount}
        />
      </Suspense>
    </>
  );
}
