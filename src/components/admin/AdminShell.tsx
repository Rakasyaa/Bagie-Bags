"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { adminLogoutAction } from "@/app/admin/login/actions";
import { LinkPendingSpinner } from "@/components/ui/LinkPendingHint";
import { cn } from "@/lib/cn";

function AdminLogoutButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-1.5 font-bold text-brand underline-offset-4 hover:underline disabled:opacity-60"
    >
      {pending ? (
        <>
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full border-[1.5px] border-brand border-t-transparent animate-spin"
          />
          <span>Keluar...</span>
        </>
      ) : (
        "Logout"
      )}
    </button>
  );
}

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/products", label: "Products", exact: false },
  { href: "/admin/customization", label: "Customization", exact: false },
  { href: "/admin/orders", label: "Orders", exact: false },
  { href: "/admin/users", label: "Users", exact: false },
  { href: "/admin/promotions", label: "Promotions", exact: false },
];

export function AdminShell({
  adminEmail,
  children,
}: {
  adminEmail: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <div className="flex min-h-screen flex-col bg-cream lg:flex-row">
      {/* Mobile Header */}
      <header className="flex items-center justify-between border-b border-rose bg-ivory px-5 py-3.5 lg:hidden">
        <Link href="/admin" className="flex items-center gap-2">
          <Image
            src="/assets/logo/logo_rb_bagiee.bags.png"
            alt="Logo Bagiee Bags"
            width={40}
            height={40}
            className="size-9 object-contain"
          />
          <span className="text-base font-extrabold tracking-[-0.07em]">Bagiee Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-full border border-rose px-3 py-1.5 text-xs font-bold"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? "Tutup" : "Menu"}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={cn(
          "w-full shrink-0 border-b border-rose bg-ivory p-5 lg:flex lg:w-64 lg:flex-col lg:justify-between lg:border-b-0 lg:border-r",
          mobileOpen ? "block" : "hidden lg:flex",
        )}
      >
        <div>
          <Link href="/admin" className="hidden items-center gap-2.5 lg:flex">
            <Image
              src="/assets/logo/logo_rb_bagiee.bags.png"
              alt="Logo Bagiee Bags"
              width={48}
              height={48}
              className="size-11 object-contain"
            />
            <div>
              <p className="text-base font-extrabold leading-tight tracking-[-0.06em]">
                Bagiee Bags
              </p>
              <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-brand">
                Admin Studio
              </p>
            </div>
          </Link>

          <nav className="mt-2 space-y-1 lg:mt-8" aria-label="Navigasi Admin">
            {ADMIN_NAV.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition",
                    active ? "bg-ink text-ivory" : "text-ink hover:bg-blush-soft",
                  )}
                >
                  <span>{item.label}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <LinkPendingSpinner className={active ? "text-blush" : "text-brand"} />
                    {active ? <span className="size-1.5 rounded-full bg-blush" /> : null}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 space-y-3 border-t border-rose/60 pt-4">
          <div className="px-1 text-[11px] text-ink-soft">
            <p className="truncate font-medium text-ink">{adminEmail}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 font-bold underline underline-offset-4 hover:text-brand"
              >
                <span>Lihat Toko ↗</span>
                <LinkPendingSpinner className="text-brand" />
              </Link>
              <form action={adminLogoutAction}>
                <AdminLogoutButton />
              </form>
            </div>
          </div>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-x-hidden px-5 py-7 md:px-10 md:py-9">{children}</main>
    </div>
  );
}

