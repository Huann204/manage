import type { DataMode } from "@/types/domain";

export function getSupabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
}

export function getSupabaseKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    ""
  );
}

export function isSupabaseConfigured(): boolean {
  const url = getSupabaseUrl();
  const key = getSupabaseKey();

  if (!url || !key) return false;
  if (!url.startsWith("https://") && !url.startsWith("http://")) return false;
  if (key.length < 20) return false;

  return true;
}

export function getDataMode(): DataMode {
  return isSupabaseConfigured() ? "supabase" : "local-demo";
}
