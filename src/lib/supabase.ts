import "server-only";
import { createClient } from "@supabase/supabase-js";

// Server-only Supabase client using the service role key. This must never
// be imported from client components — only from files under lib/repositories.
function createServiceRoleClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (see .env.example)"
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

let cached: ReturnType<typeof createServiceRoleClient> | null = null;

export function getSupabaseClient() {
  if (!cached) {
    cached = createServiceRoleClient();
  }
  return cached;
}
