import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client dengan Service Role / Secret Key.
 * HANYA dipakai untuk operasi server terotorisasi (Admin CRUD, Guest Order Lookup
 * terverifikasi, perhitungan order server-side).
 * JANGAN pernah diimpor di Client Component.
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY atau NEXT_PUBLIC_SUPABASE_URL belum diisi.");
  }
  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
