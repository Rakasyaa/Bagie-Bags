/**
 * Pemeriksaan kesiapan konfigurasi Supabase (Phase 5).
 * Service role key HANYA boleh diakses di server dan TIDAK pernah dikirim ke browser.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export const SUPABASE_BUCKETS = {
  productImages: "product-images",
  colorReferences: "color-references",
  customerUploads: "customer-uploads",
} as const;
