import type { Metadata } from "next";
import Image from "next/image";
import { PageHero } from "@/components/ui/PageHero";
import { Eyebrow } from "@/components/ui/Typography";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description: "Cerita, nilai, dan identitas Bagiee Bags.",
};

const VALUES = [
  {
    no: "01",
    title: "Made for you.",
    body: "Setiap orang punya style yang berbeda. Pilih warna, charm, dan detail yang terasa paling dekat dengan dirimu.",
  },
  {
    no: "02",
    title: "Made with care.",
    body: "Setiap charm dirangkai dengan perhatian pada detail, dari pemilihan material hingga kombinasi warna yang membuatnya nyaman dan menyenangkan untuk dipakai.",
  },
  {
    no: "03",
    title: "Made to bring joy.",
    body: "Karena detail kecil bisa membuat hari terasa sedikit lebih menyenangkan. Tambahkan charm favoritmu dan bawa sedikit lebih banyak warna ke mana pun kamu pergi.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About Bagiee Bags"
        title={
          <>
            More than
            <br />a <em>Charm.</em>
          </>
        }
        description={<p className="text-[15px]">Teman kecil untuk membawa hal-hal besar dalam hidupmu.</p>}
      />

      <section className="grid gap-12 px-[8%] py-20 md:grid-cols-2 md:gap-[10%] md:px-[12%] md:py-28">
        <div className="relative h-[360px] overflow-hidden rounded-[1.5rem] md:h-[500px]">
          <Image
            src="/assets/images/tim_bagiee.jpeg"
            alt="Tim Bagiee Bags"
            fill
            sizes="(min-width: 768px) 40vw, 90vw"
            className="object-cover saturate-[0.8]"
          />
        </div>
        <div className="md:pt-9">
          <Eyebrow>Our story</Eyebrow>
          <h2 className="display text-[clamp(34px,4vw,58px)]">
            Berawal dari hal kecil, untuk membuatnya <em>lebih berarti.</em>
          </h2>
          <div className="mt-6 space-y-4 text-sm leading-[1.85]">
            <p>
              Bagiee Bags lahir dari keinginan sederhana: membuat barang sehari-hari terasa lebih
              personal. Kami percaya bahwa detail kecil—warna, bentuk, dan charm yang kamu pilih—bisa
              menjadi cara sederhana untuk menunjukkan siapa dirimu.
            </p>
            <p>
              Dari sana, kami menciptakan berbagai bag charm yang playful, personal, dan dibuat untuk
              menemani tas kesayanganmu. Setiap koleksi kami hadir dengan pilihan warna dan karakter
              yang bisa dipadukan sesuai style, mood, dan cerita kamu.
            </p>
            <p>
              Karena bagi kami, bukan tentang memiliki tas yang berbeda, tetapi tentang membuatnya
              terasa benar-benar punyamu.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-ivory px-[8%] py-16 md:px-[12%] md:py-24">
        <Eyebrow>What we carry</Eyebrow>
        <div className="grid gap-7 md:grid-cols-3 md:gap-11">
          {VALUES.map((v) => (
            <article key={v.no} className="border-t-2 border-ink pt-4">
              <span className="font-mono text-[10px]">{v.no}</span>
              <h3 className="mb-3 mt-7 text-[25px] font-bold tracking-[-0.05em]">{v.title}</h3>
              <p className="text-[13px] leading-[1.7]">{v.body}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

