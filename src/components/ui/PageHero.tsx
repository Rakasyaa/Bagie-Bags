import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Eyebrow } from "./Typography";

/** Hero halaman dalam (Products, About, Cart, dst.) — gaya blush dari prototype lama. */
export function PageHero({
  eyebrow,
  title,
  description,
  size = "lg",
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  size?: "lg" | "md";
  className?: string;
}) {
  return (
    <section
      className={cn(
        "bg-blush px-[8%] md:px-[12%]",
        size === "lg" ? "py-20 md:py-28" : "py-14 md:py-20",
        className,
      )}
    >
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1
        className={cn(
          "display",
          size === "lg" ? "text-[clamp(50px,7vw,98px)]" : "text-[clamp(40px,5vw,72px)]",
        )}
      >
        {title}
      </h1>
      {description ? (
        <div className="mt-7 max-w-sm text-sm leading-[1.8] md:ml-[45%]">{description}</div>
      ) : null}
    </section>
  );
}

