import { PageHero } from "@/components/ui/PageHero";
import { ProductCatalogSkeleton } from "@/components/ui/Skeletons";

export default function ProductsLoading() {
  return (
    <>
      <PageHero
        eyebrow="Bagiee Store / Catalog"
        title={
          <>
            All <em>charms.</em>
          </>
        }
        description={
          <p>
            Your bag, your story. Pilih charm favoritmu, padukan warna benang sesuai mood, dan
            tambahkan photo frame agar makin personal.
          </p>
        }
      />
      <ProductCatalogSkeleton />
    </>
  );
}
