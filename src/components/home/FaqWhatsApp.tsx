"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Typography";
import { cn } from "@/lib/cn";

const FAQ_ITEMS = [
  {
    q: "Apakah warna benang bisa di-custom sendiri?",
    a: "Bisa banget! Di halaman detail setiap produk, kamu bisa memilih kombinasi warna untuk setiap slot (Slot A, B, dan C) sesuai selera.",
  },
  {
    q: "Berapa lama proses pembuatan bag charm-nya?",
    a: "Semua bag charm kami dirajut 100% handmade. Estimasi pengerjaan normal 2–4 hari kerja tergantung antrean pesanan.",
  },
  {
    q: "Bagaimana cara menambahkan foto di Photo Frame?",
    a: "Pada produk yang mendukung Photo Frame, cukup aktifkan opsi Photo Frame lalu unggah foto favoritmu langsung di halaman produk sebelum masuk keranjang.",
  },
  {
    q: "Bagaimana cara pengambilan pesanan setelah selesai?",
    a: "Pesanan diambil langsung (self-pickup). Setelah pembayaran terverifikasi dan charm selesai dirajut, admin akan mengabari kamu via WhatsApp untuk jadwal pengambilan.",
  },
];

const QUESTION_TEMPLATES = [
  "Halo Bagiee Bags! Saya mau tanya estimasi pengerjaan charmnya berapa hari ya?",
  "Kak, apakah warna benang tertentu masih tersedia untuk custom?",
  "Halo min, bagaimana ketentuan ukuran/kualitas foto untuk custom Photo Frame?",
  "Kak, pesanan saya bisa diambil di mana dan kapan saja ya?",
];

export function FaqWhatsApp({ whatsappNumber }: { whatsappNumber: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [message, setMessage] = useState(QUESTION_TEMPLATES[0]);
  const [error, setError] = useState<string | null>(null);

  function handleSelectTemplate(template: string) {
    setMessage(template);
    setError(null);
  }

  function handleSendWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setError("Tulis atau pilih template pertanyaan terlebih dahulu.");
      return;
    }
    const cleanPhone = whatsappNumber.replace(/\D/g, "");
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(trimmed)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <section id="faq" className="scroll-mt-20 bg-cream px-[6%] py-20 md:px-[8%] md:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.05fr_1fr] lg:items-start lg:gap-16">
        {/* Left: FAQ Accordion */}
        <div>
          <Eyebrow>FAQ &amp; Bantuan</Eyebrow>
          <h2 className="display text-[clamp(36px,4.2vw,58px)]">
            Masih ada yang bikin <em>penasaran?</em>
          </h2>
          <p className="mt-4 max-w-md text-sm leading-[1.8] text-ink-soft">
            Cek pertanyaan yang paling sering ditanyakan di bawah ini, atau langsung tulis
            pertanyaanmu dan kirim ke WhatsApp kami.
          </p>

          <div className="mt-8 divide-y divide-rose/80 border-y border-rose/80">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-bold transition hover:text-brand"
                  >
                    <span>{item.q}</span>
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full border border-rose text-xs transition-transform",
                        isOpen && "rotate-45 border-ink bg-ink text-ivory",
                      )}
                    >
                      +
                    </span>
                  </button>
                  {isOpen ? (
                    <p className="pb-4 pr-8 text-xs leading-[1.8] text-ink-soft">{item.a}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Template & Custom Question to WhatsApp */}
        <form
          onSubmit={handleSendWhatsApp}
          className="rounded-[1.75rem] border border-rose bg-ivory p-6 shadow-[0_20px_50px_-30px_rgba(43,32,32,0.28)] md:p-8"
        >
          <Eyebrow className="mb-1">Tanya Admin via WhatsApp</Eyebrow>
          <h3 className="text-xl font-bold tracking-[-0.03em]">
            Pilih template atau tulis pertanyaanmu sendiri
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
            Klik salah satu template cepat di bawah ini untuk langsung mengisi pesan, atau ubah dan
            tulis sesuai kebutuhanmu sebelum dikirim ke WhatsApp.
          </p>

          <div className="mt-5">
            <p className="mb-2 font-mono text-[10px] tracking-[0.06em] text-ink-soft">
              TEMPLATE PERTANYAAN CEPAT
            </p>
            <div className="flex flex-wrap gap-2">
              {QUESTION_TEMPLATES.map((tpl, i) => {
                const active = message === tpl;
                return (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-left text-[11px] leading-snug transition",
                      active
                        ? "border-ink bg-blush-soft font-semibold text-ink"
                        : "border-rose bg-cream text-ink-soft hover:border-ink/50 hover:text-ink",
                    )}
                  >
                    {i === 0 && "Estimasi pengerjaan"}
                    {i === 1 && "Tanya stok warna benang"}
                    {i === 2 && "Info custom Photo Frame"}
                    {i === 3 && "Jadwal & lokasi ambil"}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <label htmlFor="faq-wa-message" className="mb-1.5 block text-xs font-bold">
              Pesan Pertanyaanmu
            </label>
            <textarea
              id="faq-wa-message"
              rows={4}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Tulis pertanyaan apa saja seputar produk, warna, atau pesananmu..."
              className="w-full rounded-xl border border-rose bg-cream px-4 py-3 text-xs leading-relaxed focus:border-ink focus:outline-none"
            />
            {error ? <p className="mt-1.5 text-[11px] text-brand">{error}</p> : null}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[10px] text-ink-soft">
              Terhubung ke WhatsApp @bagieebags
            </span>
            <Button type="submit" variant="brand" arrow="↗">
              Kirim ke WhatsApp
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
