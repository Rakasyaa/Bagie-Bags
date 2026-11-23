import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/cn";

export function Price({
  value,
  compareAt,
  className,
  size = "sm",
}: {
  value: number;
  compareAt?: number | null;
  className?: string;
  size?: "sm" | "lg";
}) {
  const showCompare = compareAt != null && compareAt > value;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 font-mono", className)}>
      <span className={cn(size === "lg" ? "text-lg font-medium" : "text-[11px]")}>
        {formatRupiah(value)}
      </span>
      {showCompare ? (
        <s className={cn("text-ink/45", size === "lg" ? "text-sm" : "text-[10px]")}>
          <span className="sr-only">Harga sebelumnya </span>
          {formatRupiah(compareAt)}
        </s>
      ) : null}
    </p>
  );
}

