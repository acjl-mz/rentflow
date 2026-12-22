import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabasePublicEnv } from "./env";

/** Server-only Supabase client for privileged operations. Never import into client components. */
export function createPrivateClient() {
  const { url } = getSupabasePublicEnv();
  const privateKey = process.env.NEXT_PRIVATE_SUPABASE_KEY;
  if (!privateKey) throw new Error("Private Supabase server key is unavailable.");
  return createSupabaseClient<Database>(url, privateKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
