import { Hero } from "@/components/home/Hero";
import { Intro } from "@/components/home/Intro";
import { ProductPreview } from "@/components/home/ProductPreview";
import { PromoBanner } from "@/components/home/PromoBanner";
import { getActivePromotion, getHomePreview } from "@/lib/services/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [preview, promotion] = await Promise.all([
    getHomePreview(),
    getActivePromotion("home-banner"),
  ]);

  return (
    <>
      <Hero />
      <Intro />
      <ProductPreview items={preview} />
      {promotion ? <PromoBanner promotion={promotion} /> : null}
    </>
  );
}
