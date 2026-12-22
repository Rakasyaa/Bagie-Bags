import { PageHero } from "@/components/ui/PageHero";
import { CheckoutPageSkeleton } from "@/components/ui/Skeletons";

export default function CheckoutLoading() {
  return (
    <>
      <PageHero
        size="md"
        eyebrow="Checkout"
        title={
          <>
            Selesaikan
            <br />
            <em>pesananmu.</em>
          </>
        }
      />
      <CheckoutPageSkeleton />
    </>
  );
}
