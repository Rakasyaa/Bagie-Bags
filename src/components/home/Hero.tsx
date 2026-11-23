import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Typography";

export function Hero() {
  return (
    <section className="relative grid overflow-hidden bg-blush md:min-h-[570px] md:grid-cols-[47%_46%_7%] md:pl-[9.5%]">
      <div className="px-[8%] pb-10 pt-16 md:px-0 md:pb-16 md:pr-6 md:pt-20">
        <Eyebrow>Try something new</Eyebrow>
        <h1 className="display text-[clamp(48px,6.4vw,92px)]">
          Make your Bag
          <br />
          <em>Even Better.</em>
        </h1>
        <p className="mb-7 mt-7 max-w-[415px] text-sm leading-[1.8]">
          Karena setiap detail bisa bercerita tentang siapa kamu. Personalisasikan tasmu dengan charm
          yang sesuai dengan style dan ceritamu.
        </p>
        <ButtonLink href="#koleksi" arrow="↓">
          Lihat Koleksi
        </ButtonLink>
      </div>

      <div className="relative h-[380px] md:h-full">
        <div className="absolute inset-x-[10%] bottom-6 top-6 rounded-full bg-blush-soft/70 blur-2xl md:inset-x-[5%]" />
        <Image
          src="/assets/images/bloomie.png"
          alt="Bag charm Bloomie dari Bagiee Bags"
          fill
          priority
          sizes="(min-width: 768px) 46vw, 100vw"
          className="object-contain p-4 transition-transform duration-700 hover:-rotate-2 md:p-8"
        />
        <p className="absolute bottom-4 right-4 z-10 text-right font-mono text-[9px] tracking-[0.1em]">
          Everything&apos;s About
          <br />
          CHARM
        </p>
      </div>

      <p className="hidden self-center font-mono text-[10px] tracking-[0.12em] [writing-mode:vertical-rl] md:block">
        MADE WITH LOVE AND CARE 💜
      </p>
    </section>
  );
}

