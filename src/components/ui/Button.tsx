import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "light" | "outline" | "brand" | "ghost";
type Size = "md" | "lg" | "sm";

const base =
  "inline-flex items-center justify-center gap-3 rounded-full font-bold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-wine",
  brand: "bg-brand text-white hover:bg-brand-dark",
  light: "bg-ivory text-ink hover:bg-white",
  outline: "border border-ink text-ink hover:bg-ink hover:text-white",
  ghost: "text-ink hover:bg-blush-soft",
};

const sizes: Record<Size, string> = {
  sm: "px-4 py-2.5 text-xs",
  md: "px-5 py-3.5 text-xs",
  lg: "px-6 py-4 text-sm",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

function Arrow({ children, variant }: { children: ReactNode; variant: Variant }) {
  return (
    <span
      aria-hidden
      className={cn(
        "text-base leading-none transition-transform duration-200 group-hover:translate-x-0.5",
        variant === "primary" || variant === "brand" ? "text-blush" : "",
      )}
    >
      {children}
    </span>
  );
}

interface CommonProps {
  variant?: Variant;
  size?: Size;
  arrow?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  arrow,
  className,
  children,
  ...props
}: CommonProps & ComponentProps<"button">) {
  return (
    <button className={cn("group", buttonClasses(variant, size, className))} {...props}>
      {children}
      {arrow ? <Arrow variant={variant}>{arrow}</Arrow> : null}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  arrow,
  className,
  children,
  ...props
}: CommonProps & ComponentProps<typeof Link>) {
  return (
    <Link className={cn("group", buttonClasses(variant, size, className))} {...props}>
      {children}
      {arrow ? <Arrow variant={variant}>{arrow}</Arrow> : null}
    </Link>
  );
}

