import Link from "next/link";
import { Eyebrow } from "@/components/ui/Typography";

export function Intro() {
  return (
    <section id="about" className="px-[8%] py-20 md:grid md:grid-cols-[50%_40%] md:gap-x-[10%] md:px-[12%] md:py-32">
      <Eyebrow className="md:col-start-1">The Bagiee way</Eyebrow>
      <h2 className="display text-[clamp(39px,4.8vw,68px)] md:col-start-1">
        Made to be
        <br />
        <em>Uniquely Yours.</em>
      </h2>
      <p className="mt-8 text-[15px] leading-[1.8] md:col-start-2 md:row-start-2 md:mt-1">
        Kami percaya hal-hal kecil bisa membuat sesuatu terasa lebih personal. Bagiee Bags hadir untuk
        membantu kamu menuangkannya lewat detail-detail kecil yang bisa kamu pilih, padukan, dan
        jadikan milikmu sendiri.
      </p>
      <Link
        href="/about"
        className="group mt-6 inline-flex items-center gap-2 text-xs font-bold md:col-start-2 md:self-end"
      >
        Kenali kami lebih dekat
        <span className="transition-transform group-hover:translate-x-1">→</span>
      </Link>
    </section>
  );
}

