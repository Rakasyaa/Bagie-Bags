import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedPublicClient: SupabaseClient | null = null;

/**
 * Stateless public Supabase client (anon key, tanpa cookies).
 * Aman dipakai di dalam `unstable_cache` dan Server Component publik untuk
 * membaca katalog aktif sesuai RLS publik tanpa memaksa dynamic rendering.
 */
export function createSupabasePublicClient(): SupabaseClient {
  if (cachedPublicClient) return cachedPublicClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Supabase environment variables belum dikonfigurasi.");
  }

  cachedPublicClient = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  return cachedPublicClient;
}
