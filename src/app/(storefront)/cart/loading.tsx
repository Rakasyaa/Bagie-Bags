import { PageHero } from "@/components/ui/PageHero";
import { CartPageSkeleton } from "@/components/ui/Skeletons";

export default function CartLoading() {
  return (
    <>
      <PageHero
        size="md"
        eyebrow="Your bag & orders"
        title={
          <>
            Keranjang &amp;
            <br />
            <em>pesananmu.</em>
          </>
        }
      />
      <CartPageSkeleton />
    </>
  );
}
