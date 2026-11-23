import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("eyebrow mb-4", className)}>{children}</p>;
}

type BadgeTone = "ivory" | "ink" | "brand" | "blush" | "muted";

const tones: Record<BadgeTone, string> = {
  ivory: "bg-ivory text-ink",
  ink: "bg-ink text-ivory",
  brand: "bg-brand text-white",
  blush: "bg-blush text-ink",
  muted: "bg-ink/10 text-ink",
};

export function Badge({
  children,
  tone = "ivory",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.08em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

