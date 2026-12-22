import { Hero } from "@/components/home/Hero";
import { Intro } from "@/components/home/Intro";
import { HomeProductPreviewSkeleton, HomePromoBannerSkeleton } from "@/components/ui/Skeletons";

export default function HomeLoading() {
  return (
    <>
      <Hero />
      <Intro />
      <HomeProductPreviewSkeleton />
      <HomePromoBannerSkeleton />
    </>
  );
}
