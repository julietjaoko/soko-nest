import { createClient, SupabaseClient } from "@supabase/supabase-js";

function sanitizeSupabaseUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^["']|["']$/g, "");
  if (!cleaned || cleaned.includes("YOUR_PROJECT_REF")) return null;

  try {
    const parsed = new URL(cleaned);
    if (parsed.hostname === "supabase.com" && parsed.pathname.includes("/project/")) {
      const ref = parsed.pathname.split("/project/")[1]?.split("/")[0];
      if (ref) return `https://${ref}.supabase.co`;
    }
    return parsed.origin;
  } catch {
    console.error("[Supabase] Invalid SUPABASE_URL format.");
    return null;
  }
}

export function getSupabaseServerClient(): SupabaseClient | null {
  const url = sanitizeSupabaseUrl(
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  );
  const rawKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const key = rawKey?.replace(/^["']|["']$/g, "");

  if (!url || !key || key.includes("PASTE_YOUR_SUPABASE")) {
    return null;
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
