"use client";

import Image from "next/image";
import { useState } from "react";
import type { ProductImage as ProductImageType } from "@/types";
import { ProductImage } from "@/components/ui/ProductImage";
import { cn } from "@/lib/cn";

export function ProductGallery({
  images,
  name,
}: {
  images: ProductImageType[];
  name: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = images[activeIndex] ?? images[0];

  return (
    <div className="space-y-3 md:sticky md:top-24 md:self-start">
      <div className="aspect-[4/5] w-full overflow-hidden rounded-[1.75rem] bg-blush shadow-[0_20px_50px_-30px_rgba(43,32,32,0.3)]">
        <ProductImage
          src={current?.url}
          alt={current?.alt ?? name}
          name={name}
          sizes="(min-width: 1024px) 48vw, 95vw"
          priority
          fit={current?.url.endsWith(".png") ? "contain" : "cover"}
          className="h-full w-full"
          imageClassName={current?.url.endsWith(".png") ? "p-6" : ""}
        />
      </div>

      {images.length > 1 ? (
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5" role="list" aria-label="Galeri foto produk">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActiveIndex(i)}
              aria-label={`Lihat foto ${i + 1}: ${img.alt}`}
              aria-current={i === activeIndex ? "true" : undefined}
              className={cn(
                "relative aspect-square overflow-hidden rounded-xl border-2 bg-blush transition",
                i === activeIndex
                  ? "border-ink ring-2 ring-ink/15"
                  : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <Image
                src={img.url}
                alt={img.alt}
                fill
                sizes="100px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

