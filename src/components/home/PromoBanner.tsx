import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Typography";
import type { Promotion } from "@/types";

export function PromoBanner({ promotion }: { promotion: Promotion }) {
  const [slash, ...rest] = promotion.decoration.split("/");
  return (
    <section className="flex min-h-[360px] items-end justify-between gap-8 bg-brand px-[8%] py-16 text-ivory md:min-h-[410px] md:px-[10%] md:py-[72px]">
      <div>
        <Eyebrow>{promotion.eyebrow}</Eyebrow>
        <h2 className="display mb-8 text-[clamp(44px,5.5vw,75px)]">
          {promotion.titleLines.map((line, i) => (
            <span key={line}>
              {line}
              {i < promotion.titleLines.length - 1 ? <br /> : " "}
            </span>
          ))}
          <em>{promotion.titleEmphasis}</em>
        </h2>
        <ButtonLink href={promotion.ctaHref} variant="light" arrow="↗">
          {promotion.ctaLabel}
        </ButtonLink>
      </div>
      {promotion.decoration ? (
        <p aria-hidden className="hidden font-serif text-[clamp(65px,10vw,135px)] leading-[0.8] md:block">
          {slash}
          {rest.length ? <span className="font-mono text-[0.4em]">/</span> : null}
          {rest.join("/")}
        </p>
      ) : null}
    </section>
  );
}

