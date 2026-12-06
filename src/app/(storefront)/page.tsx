import { FaqWhatsApp } from "@/components/home/FaqWhatsApp";
import { Hero } from "@/components/home/Hero";
import { Intro } from "@/components/home/Intro";
import { ProductPreview } from "@/components/home/ProductPreview";
import { PromoBanner } from "@/components/home/PromoBanner";
import { getActivePromotion, getHomePreview, getStoreSettings } from "@/lib/services/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [preview, promotion, settings] = await Promise.all([
    getHomePreview(),
    getActivePromotion("home-banner"),
    getStoreSettings(),
  ]);

  return (
    <>
      <Hero />
      <Intro />
      <ProductPreview items={preview} />
      {promotion ? <PromoBanner promotion={promotion} /> : null}
      <FaqWhatsApp whatsappNumber={settings.whatsappNumber} />
    </>
  );
}
