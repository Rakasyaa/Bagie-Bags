"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LinkPendingSpinner } from "@/components/ui/LinkPendingHint";
import { useCartCount } from "@/lib/cart/use-cart";
import { cn } from "@/lib/cn";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Produk" },
  { href: "/about", label: "Tentang Kami" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const cartCount = useCartCount();
  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-rose/80 bg-cream/90 backdrop-blur-md">
      <div className="flex h-[68px] items-center justify-between px-[5%] md:h-[83px] md:pl-[4.7%] md:pr-[3%]">
        <Link href="/" className="flex items-center gap-2" onClick={close}>
          <Image
            src="/assets/logo/logo_rb_bagiee.bags.png"
            alt="Logo Bagiee Bags"
            width={70}
            height={70}
            priority
            className="size-12 object-contain md:size-[64px]"
          />
          <span className="text-xl font-extrabold tracking-[-0.08em] md:text-2xl">Bagiee Bags</span>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-9 md:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className={cn(
                "relative inline-flex items-center gap-1.5 text-sm font-semibold transition-colors hover:text-brand",
                "after:absolute after:-bottom-1.5 after:left-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:rounded-full after:bg-brand after:transition-transform",
                isActive(pathname, item.href) && "text-brand after:scale-x-100",
              )}
            >
              <span>{item.label}</span>
              <LinkPendingSpinner className="text-brand" />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 md:gap-2">
          <Link
            href="/cart"
            onClick={close}
            aria-label={`Keranjang, ${cartCount} item`}
            className={cn(
              "relative grid size-10 place-items-center rounded-full transition hover:bg-blush",
              isActive(pathname, "/cart") && "bg-blush",
            )}
          >
            <Image src="/assets/icons/card.png" alt="" width={20} height={20} className="size-5" />
            {cartCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full bg-brand px-1 font-mono text-[10px] leading-[18px] text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            ) : null}
          </Link>
          <Link
            href="/account"
            onClick={close}
            aria-label="Akun"
            className={cn(
              "grid size-10 place-items-center rounded-full transition hover:bg-blush",
              isActive(pathname, "/account") && "bg-blush",
            )}
          >
            <Image src="/assets/icons/user.png" alt="" width={20} height={20} className="size-5" />
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full text-xl transition hover:bg-blush md:hidden"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id="mobile-nav"
          aria-label="Navigasi mobile"
          className="animate-fade-up flex flex-col gap-1 border-t border-rose/60 bg-cream px-[5%] py-4 md:hidden"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold transition hover:bg-blush-soft",
                isActive(pathname, item.href) && "bg-blush-soft text-brand",
              )}
            >
              <span>{item.label}</span>
              <LinkPendingSpinner className="text-brand" />
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}

