import { createClient } from "@supabase/supabase-js";
import Storage from "expo-sqlite/kv-store";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error("Configure EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
}

export const supabase = createClient(url, publishableKey, {
  auth: { storage: Storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});
