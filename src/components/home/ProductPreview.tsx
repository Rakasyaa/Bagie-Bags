import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Price } from "@/components/ui/Price";
import { Eyebrow } from "@/components/ui/Typography";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import type { HomePreviewEntry } from "@/lib/services/catalog";

/**
 * Section "Find your charm" versi editorial: memperkenalkan produk unggulan
 * dengan layout zig-zag (gambar kiri/kanan bergantian), bukan grid katalog.
 */
export function ProductPreview({ items }: { items: HomePreviewEntry[] }) {
  return (
    <section id="koleksi" className="scroll-mt-20 bg-ivory px-[6%] py-20 md:px-[8%] md:py-28">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <Eyebrow>Meet the charms</Eyebrow>
            <h2 className="display text-[clamp(42px,4.8vw,68px)]">
              Find your <em>charm.</em>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-[1.8] text-ink-soft">
            Kenalan dulu dengan teman-teman kecil yang siap menemani tasmu. Semuanya dirajut tangan, dan
            warnanya bisa kamu pilih sendiri.
          </p>
        </header>

        <div className="mt-16 space-y-20 md:mt-24 md:space-y-32">
          {items.map((item, index) => {
            const reversed = index % 2 === 1;
            return (
              <article
                key={item.id}
                className="grid items-center gap-8 md:grid-cols-2 md:gap-16 lg:gap-24"
              >
                <div className={cn("relative", reversed && "md:order-2")}>
                  <div
                    aria-hidden
                    className={cn(
                      "absolute -inset-3 rounded-[2rem] bg-blush/60 transition-transform duration-500 md:-inset-4",
                      reversed ? "rotate-2" : "-rotate-2",
                    )}
                  />
                  <div className="group relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-white shadow-[0_20px_50px_-25px_rgba(43,32,32,0.35)]">
                    <Image
                      src={item.image.url}
                      alt={item.image.alt}
                      fill
                      sizes="(min-width: 768px) 45vw, 90vw"
                      className="object-contain transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </div>
                </div>

                <div className={cn("md:px-2", reversed && "md:order-1")}>
                  <p className="font-mono text-[11px] tracking-[0.1em] text-brand">
                    {formatCount(index + 1)} <span className="text-ink/40">/ {formatCount(items.length)}</span>
                  </p>
                  <Eyebrow className="mt-4">{item.eyebrow}</Eyebrow>
                  <h3 className="display text-[clamp(36px,4vw,58px)]">{item.title}</h3>
                  <p className="mt-6 max-w-md text-[15px] leading-[1.8] text-ink-soft">
                    {item.description}
                  </p>

                  <ul className="mt-6 flex flex-wrap gap-2" aria-label={`Keunggulan ${item.title}`}>
                    {item.highlights.map((h) => (
                      <li
                        key={h}
                        className="rounded-full border border-rose px-3 py-1.5 font-mono text-[10px] tracking-[0.04em]"
                      >
                        {h}
                      </li>
                    ))}
                  </ul>

                  {item.product ? (
                    <div className="mt-8 flex flex-wrap items-center gap-5">
                      <Price
                        value={item.product.price}
                        compareAt={item.product.compareAtPrice}
                        size="lg"
                      />
                      <Link
                        href={`/products/${item.product.slug}`}
                        className="group inline-flex items-center gap-2 text-xs font-bold underline-offset-4 hover:underline"
                      >
                        Lihat {item.title}
                        <span className="transition-transform group-hover:translate-x-1">→</span>
                      </Link>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-20 flex justify-center md:mt-28">
          <ButtonLink href="/products" size="lg" arrow="→">
            Explore All Products
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

