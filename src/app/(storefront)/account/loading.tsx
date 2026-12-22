import { PageHero } from "@/components/ui/PageHero";
import { AccountPageSkeleton } from "@/components/ui/Skeletons";

export default function AccountLoading() {
  return (
    <>
      <PageHero
        size="md"
        eyebrow="My account"
        title={
          <>
            Halo,
            <br />
            <em>Bagiee friend.</em>
          </>
        }
      />
      <AccountPageSkeleton />
    </>
  );
}
