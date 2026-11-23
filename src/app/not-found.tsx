import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <EmptyState
      title="Halaman tidak ditemukan."
      description="Mungkin charm yang kamu cari sudah pindah tempat. Yuk, lihat koleksi lainnya."
      action={
        <>
          <ButtonLink href="/products" arrow="→">
            Lihat Produk
          </ButtonLink>
          <ButtonLink href="/" variant="outline">
            Ke Beranda
          </ButtonLink>
        </>
      }
    />
  );
}

