import Image from "next/image";
import Link from "next/link";
import { getStoreSettings } from "@/lib/services/catalog";

export async function Footer() {
  const settings = await getStoreSettings();

  return (
    <footer className="bg-ink px-[7%] pb-6 pt-14 text-blush md:px-[5%]">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.6fr_1.5fr_1.4fr_1fr]">
        <Link href="/" className="flex items-center gap-2 self-start">
          <Image
            src="/assets/logo/logo_rb_bagiee.bags.png"
            alt="Logo Bagiee Bags"
            width={64}
            height={64}
            className="size-14 object-contain"
          />
          <span className="text-2xl font-extrabold tracking-[-0.08em]">Bagiee Bags</span>
        </Link>

        <div className="space-y-3 text-xs leading-[1.8]">
          <p>Everyday charm, better stories.</p>
          <a
            href={`https://wa.me/${settings.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 font-bold transition hover:text-white"
          >
            <Image src="/assets/icons/whatsapp.png" alt="" width={24} height={24} className="size-6" />
            Contact us via WhatsApp
          </a>
        </div>

        <div className="space-y-2 text-xs leading-[1.8]">
          <p className="font-mono text-[10px] tracking-[0.08em] text-rose">SOSIAL MEDIA</p>
          <ul className="space-y-1.5">
            <li>
              <a
                href={settings.instagramUrl || "https://www.instagram.com/bagiee.bags"}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-white"
              >
                <span className="text-rose/80">Instagram:</span>{" "}
                <span className="font-semibold">bagiee.bags</span> ↗
              </a>
            </li>
            <li>
              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-white"
              >
                <span className="text-rose/80">WhatsApp:</span>{" "}
                <span className="font-semibold">0895-6389-21313 (@bagieebags)</span> ↗
              </a>
            </li>
            <li>
              <a
                href="https://www.tiktok.com/@bagiee.bags"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-white"
              >
                <span className="text-rose/80">TikTok:</span>{" "}
                <span className="font-semibold">@bagiee.bags</span> ↗
              </a>
            </li>
          </ul>
        </div>

        <nav aria-label="Tautan footer" className="grid content-start gap-1.5 text-xs leading-[1.8]">
          <p className="font-mono text-[10px] tracking-[0.08em] text-rose">NAVIGASI</p>
          <Link href="/about" className="transition hover:text-white">
            Tentang Kami
          </Link>
          <Link href="/products" className="transition hover:text-white">
            Produk
          </Link>
          <Link href="/#faq" className="transition hover:text-white">
            FAQ
          </Link>
        </nav>
      </div>

      <p className="mt-10 border-t border-rose/60 pt-5 font-mono text-[9px] tracking-[0.06em]">
        © 2026 Bagiee Bags. Everything About Charm.
      </p>
    </footer>
  );
}

