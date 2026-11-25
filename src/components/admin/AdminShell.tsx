"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { adminLogoutAction } from "@/app/admin/login/actions";
import { Badge } from "@/components/ui/Typography";
import { cn } from "@/lib/cn";
import { demoActions } from "@/lib/store/demo-store";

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
  liveMode = false,
  children,
}: {
  adminEmail: string;
  liveMode?: boolean;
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
            {ADMIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition",
                  isActive(item.href, item.exact)
                    ? "bg-ink text-ivory"
                    : "text-ink hover:bg-blush-soft",
                )}
              >
                <span>{item.label}</span>
                {isActive(item.href, item.exact) ? (
                  <span className="size-1.5 rounded-full bg-blush" />
                ) : null}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-6 space-y-3 border-t border-rose/60 pt-4">
          <div className="rounded-xl bg-blush-soft/80 p-3 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-wine">
                {liveMode ? "Supabase Live" : "Preview Mode"}
              </span>
              <Badge tone={liveMode ? "ink" : "ivory"}>{liveMode ? "DB" : "Local"}</Badge>
            </div>
            <p className="mt-1 leading-relaxed text-ink-soft">
              {liveMode
                ? "Terhubung langsung ke PostgreSQL & Storage Supabase."
                : "Perubahan tersimpan di browser sementara hingga Supabase dikonfigurasi."}
            </p>
            {!liveMode ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Reset seluruh data demo kembali ke kondisi awal?")) {
                    demoActions.resetAll();
                  }
                }}
                className="mt-2 font-mono text-[10px] font-medium text-brand underline underline-offset-4"
              >
                Reset data demo
              </button>
            ) : null}
          </div>

          <div className="px-1 text-[11px] text-ink-soft">
            <p className="truncate font-medium text-ink">{adminEmail}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <Link href="/" className="font-bold underline underline-offset-4 hover:text-brand">
                Lihat Toko ↗
              </Link>
              <form action={adminLogoutAction}>
                <button
                  type="submit"
                  className="font-bold text-brand hover:underline underline-offset-4"
                >
                  Logout
                </button>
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

