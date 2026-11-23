import Image from "next/image";
import type { ReactNode } from "react";

export function EmptyState({
  icon = "/assets/icons/card.png",
  title,
  description,
  action,
}: {
  icon?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-lg px-6 py-20 text-center md:py-24">
      <div className="mx-auto grid size-20 place-items-center rounded-full border border-rose bg-blush">
        <Image src={icon} alt="" width={34} height={34} className="size-8 object-contain" />
      </div>
      <h2 className="mt-6 text-[clamp(26px,3vw,36px)] font-bold tracking-[-0.055em]">{title}</h2>
      {description ? (
        <div className="mx-auto mt-3 max-w-sm text-sm leading-[1.8] text-ink-soft">{description}</div>
      ) : null}
      {action ? <div className="mt-8 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

