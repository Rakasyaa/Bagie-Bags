import { Suspense } from "react";
import { FaqWhatsApp } from "@/components/home/FaqWhatsApp";
import { Hero } from "@/components/home/Hero";
import { Intro } from "@/components/home/Intro";
import { ProductPreview } from "@/components/home/ProductPreview";
import { PromoBanner } from "@/components/home/PromoBanner";
import { HomeProductPreviewSkeleton, HomePromoBannerSkeleton } from "@/components/ui/Skeletons";
import { mockStoreSettings } from "@/lib/data/mock/content";
import { getActivePromotion, getHomePreview } from "@/lib/services/catalog";

export const dynamic = "force-dynamic";

async function HomePreviewSection() {
  const preview = await getHomePreview();
  return <ProductPreview items={preview} />;
}

async function HomePromoSection() {
  const promotion = await getActivePromotion("home-banner");
  return promotion ? <PromoBanner promotion={promotion} /> : null;
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <Intro />
      <Suspense fallback={<HomeProductPreviewSkeleton />}>
        <HomePreviewSection />
      </Suspense>
      <Suspense fallback={<HomePromoBannerSkeleton />}>
        <HomePromoSection />
      </Suspense>
      <FaqWhatsApp whatsappNumber={mockStoreSettings.whatsappNumber} />
    </>
  );
}
