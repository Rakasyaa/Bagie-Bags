import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { Eyebrow } from "@/components/ui/Typography";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description: "Cerita, nilai, cara memesan, dan identitas Bagiee Bags.",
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

const ORDER_STEPS = [
  {
    no: "01",
    title: "Pilih Charm & Custom Warna",
    body: "Buka halaman Produk, pilih bag charm favoritmu, lalu atur kombinasi warna benang (Slot A, B, C) dan tambahkan Photo Frame jika ingin menyelipkan foto pilihanmu.",
  },
  {
    no: "02",
    title: "Masukkan Keranjang & Isi Data",
    body: "Klik Tambah ke Keranjang, cek kembali pilihanmu di Keranjang, lalu lanjut ke Checkout untuk mengisi Nama, Email, dan nomor WhatsApp aktif.",
  },
  {
    no: "03",
    title: "Bayar via QRIS & Unggah Bukti",
    body: "Scan kode QRIS resmi Bagiee Bags sesuai total tagihan di halaman Checkout, lalu langsung unggah foto/screenshot bukti pembayarannya sebelum membuat pesanan.",
  },
  {
    no: "04",
    title: "Lacak & Ambil Pesanan",
    body: "Simpan kode pesanan (BGE-...) untuk memantau status pembuatan. Setelah charm selesai dirajut, admin akan menghubungi kamu via WhatsApp untuk pengambilan pesanan.",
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

      <section id="cara-memesan" className="bg-cream px-[8%] py-16 md:px-[12%] md:py-24">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <Eyebrow>How to order</Eyebrow>
            <h2 className="display text-[clamp(34px,4vw,54px)]">
              Cara mudah <em>memesan.</em>
            </h2>
          </div>
          <ButtonLink href="/products" variant="brand" arrow="→">
            Mulai Pilih Charm
          </ButtonLink>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ORDER_STEPS.map((step) => (
            <article
              key={step.no}
              className="rounded-[1.5rem] border border-rose/80 bg-ivory p-6 transition hover:border-ink/40"
            >
              <span className="inline-block rounded-full bg-blush-soft px-3 py-1 font-mono text-[10px] font-bold text-wine">
                LANGKAH {step.no}
              </span>
              <h3 className="mt-4 text-lg font-bold tracking-[-0.03em]">{step.title}</h3>
              <p className="mt-2.5 text-[13px] leading-[1.75] text-ink-soft">{step.body}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

