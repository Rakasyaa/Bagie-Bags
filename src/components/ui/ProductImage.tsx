import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Gambar produk. Jika produk belum punya foto (mis. data menunggu admin),
 * tampilkan kartu brand — bukan gambar acak.
 */
export function ProductImage({
  src,
  alt,
  name,
  sizes,
  priority,
  className,
  imageClassName,
  fit = "cover",
}: {
  src: string | null | undefined;
  alt: string;
  name: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  imageClassName?: string;
  fit?: "cover" | "contain";
}) {
  return (
    <div className={cn("relative overflow-hidden bg-blush", className)}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className={cn(fit === "cover" ? "object-cover" : "object-contain", imageClassName)}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_30%_20%,var(--color-blush-soft),var(--color-blush))] p-6 text-center">
          <Image
            src="/assets/logo/logo_rb_bagiee.bags.png"
            alt=""
            width={72}
            height={72}
            className="size-16 object-contain opacity-80"
          />
          <p className="text-2xl font-extrabold tracking-[-0.06em] text-wine">{name}</p>
          <p className="eyebrow text-wine/70">Foto segera hadir</p>
        </div>
      )}
    </div>
  );
}

