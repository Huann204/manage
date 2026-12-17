import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseKey, getSupabaseUrl } from "@/lib/supabase/config";

let cachedClient: SupabaseClient | null = null;

/**
 * Reuse a lightweight server-side Supabase client without per-request cookies overhead,
 * since app authentication is managed separately via the HMAC `autocare_session` cookie.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  if (!cachedClient) {
    cachedClient = createClient(getSupabaseUrl(), getSupabaseKey(), {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedClient;
}
