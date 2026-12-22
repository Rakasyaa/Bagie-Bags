import Link from "next/link";
import type { Category, Product } from "@/types";
import { CardPendingOverlay } from "@/components/ui/LinkPendingHint";
import { Badge } from "@/components/ui/Typography";
import { Price } from "@/components/ui/Price";
import { ProductImage } from "@/components/ui/ProductImage";
import {
  availabilityLabel,
  collectionLabel,
  getAvailability,
  isCustomizable,
} from "@/lib/catalog";

export function ProductCard({
  product,
  category,
}: {
  product: Product;
  category?: Category;
}) {
  const availability = getAvailability(product);
  const primaryBadge = product.collections[0] ? collectionLabel[product.collections[0]] : null;
  const cover = product.images[0];

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block rounded-2xl transition-transform duration-300 hover:-translate-y-1.5"
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-blush">
        <ProductImage
          src={cover?.url}
          alt={cover?.alt ?? product.name}
          name={product.name}
          sizes="(min-width: 1024px) 23vw, (min-width: 640px) 45vw, 90vw"
          className="h-full w-full"
          imageClassName="transition-transform duration-500 group-hover:scale-105"
        />

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {primaryBadge ? <Badge tone="ivory">{primaryBadge}</Badge> : null}
          {product.collaboration ? <Badge tone="ink">× {product.collaboration}</Badge> : null}
          {availability === "out_of_stock" ? (
            <Badge tone="brand">Habis</Badge>
          ) : availability === "pre_order" ? (
            <Badge tone="blush">Pre-order</Badge>
          ) : null}
        </div>

        <CardPendingOverlay />

        {isCustomizable(product) ? (
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <span className="rounded-full bg-ink/85 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.08em] text-ivory backdrop-blur-sm">
              {product.customization.colorSlots.length > 0 ? "Custom Warna" : "Custom Foto"}
            </span>
            <span className="grid size-7 place-items-center rounded-full bg-ivory text-xs text-ink shadow-sm">
              →
            </span>
          </div>
        ) : null}
      </div>

      <div className="mt-3.5 flex items-start justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold tracking-[-0.02em] transition-colors group-hover:text-brand">
            {product.name}
          </h3>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-soft">
            {category?.name ?? "Bagiee"} · {availabilityLabel[availability]}
          </p>
        </div>
        <Price
          value={product.price}
          compareAt={product.compareAtPrice}
          className="shrink-0 justify-end"
        />
      </div>
    </Link>
  );
}

