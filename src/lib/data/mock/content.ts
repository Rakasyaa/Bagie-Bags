import type { HomePreviewItem, Promotion, StoreSettings } from "@/types";

export const mockStoreSettings: StoreSettings = {
  photoFrameAddonPrice: 3000,
  photoUpload: {
    maxBytes: 5 * 1024 * 1024,
    acceptedTypes: ["image/jpeg", "image/png", "image/webp"],
  },
  whatsappNumber: "62895638921313",
  instagramUrl: "https://www.instagram.com/bagiee.bags",
  shippingNote: "Ongkos kirim dikonfirmasi admin via WhatsApp setelah pesanan dibuat.",
};

/** Konten section Product Preview di homepage (mengikuti README). */
export const mockHomePreview: HomePreviewItem[] = [
  {
    id: "whats-in-our-charm",
    eyebrow: "The anatomy",
    title: "What's in Our Charm?",
    description:
      "Setiap charm Bagiee dirangkai dari detail kecil yang dipilih dengan hati-hati — dari pengait yang kokoh sampai foto favoritmu sendiri.",
    image: { url: "/assets/products/produk (1).jpeg", alt: "Anatomi bag charm Bagiee" },
    highlights: ["Sturdy clasp", "100% handmade macrame", "Custom photo frame", "Cute star charm"],
    productSlug: null,
  },
  {
    id: "lipiee",
    eyebrow: "Best seller",
    title: "Lipiee",
    description:
      "Pouch macrame mungil yang menjaga lip product favoritmu tetap dekat. Praktis, lucu, dan selalu siap dibawa.",
    image: { url: "/assets/products/produk (2).jpeg", alt: "Bag charm Lipiee" },
    highlights: ["Muat lip balm & lip tint", "Pilih 3 warna benang"],
    productSlug: "lipiee",
  },
  {
    id: "wiggie",
    eyebrow: "New arrival",
    title: "Wiggie",
    description:
      "Rumbai warna-warni dengan simpul playful yang ikut bergoyang setiap kamu melangkah. Kecil, ringan, penuh karakter.",
    image: { url: "/assets/products/produk (3).jpeg", alt: "Bag charm Wiggie" },
    highlights: ["Tiga rumbai warna pilihan", "Ringan & playful"],
    productSlug: "wiggie",
  },
  {
    id: "bloomie",
    eyebrow: "Best seller",
    title: "Bloomie",
    description:
      "Bunga macrame yang selalu mekar. Padukan warna kelopak, putik, dan rumbai untuk Bloomie yang benar-benar milikmu.",
    image: { url: "/assets/products/produk (4).jpeg", alt: "Bag charm Bloomie dengan photo frame" },
    highlights: ["Kelopak, putik & rumbai custom", "Favorit para Bagiee friends"],
    productSlug: "bloomie",
  },
];

export const mockPromotions: Promotion[] = [
  {
    id: "promo-halloween",
    placement: "home-banner",
    eyebrow: "Limited drop",
    titleLines: ["Spooky, but", "make it"],
    titleEmphasis: "cute.",
    ctaLabel: "Jelajahi koleksi",
    ctaHref: "/products",
    decoration: "10/31",
    isActive: true,
  },
];

