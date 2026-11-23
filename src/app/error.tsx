"use client";

import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <EmptyState
      title="Ups, ada yang tidak beres."
      description="Terjadi kesalahan saat memuat halaman. Coba muat ulang sebentar lagi."
      action={
        <>
          <Button onClick={reset} arrow="↻">
            Coba lagi
          </Button>
          <ButtonLink href="/" variant="outline">
            Ke Beranda
          </ButtonLink>
        </>
      }
    />
  );
}

