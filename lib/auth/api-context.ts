import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient as createWebClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { isUuid } from "@/lib/core/request-validation";
import type { Database } from "@/lib/supabase/database.types";

export type ApiContextResult =
  | { ok: true; supabase: Awaited<ReturnType<typeof createWebClient>> | ReturnType<typeof createSupabaseClient<Database>>; user: { id: string; email?: string }; business: { id: string; name: string; role: string; business_type?: string | null; currency_code?: string | null; timezone?: string | null } | null; authMode: "cookie" | "bearer" }
  | { ok: false; status: 401 | 422 | 503; error: string };

function readBearerToken(request: Request): string | null {
  const value = request.headers.get("authorization");
  if (!value) return null;
  const match = /^Bearer ([A-Za-z0-9._~-]+)$/.exec(value);
  return match?.[1] ?? null;
}

/**
 * Resolves a user from either the existing SSR cookie session or a native
 * Supabase access token. A supplied business ID is only a selector: membership
 * and role are always reloaded and verified server-side.
 */
export async function createApiContext(request: Request): Promise<ApiContextResult> {
  const authorization = request.headers.get("authorization");
  const bearer = readBearerToken(request);
  if (authorization && !bearer) return { ok: false, status: 401, error: "Token de autenticação inválido." };

  if (!bearer) {
    const supabase = await createWebClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return { ok: false, status: 401, error: "Autenticação necessária." };
    const business = await getActiveBusiness();
    return { ok: true, supabase, user, business, authMode: "cookie" };
  }

  const { url, publishableKey } = getSupabasePublicEnv();
  const supabase = createSupabaseClient<Database>(url, publishableKey, {
    global: { headers: { Authorization: `Bearer ${bearer}` } },
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { data: { user }, error } = await supabase.auth.getUser(bearer);
  if (error || !user) return { ok: false, status: 401, error: "Sessão móvel inválida ou expirada." };

  const businessId = request.headers.get("x-rentflow-business-id");
  if (!businessId) return { ok: true, supabase, user, business: null, authMode: "bearer" };
  if (!isUuid(businessId)) return { ok: false, status: 422, error: "Negócio inválido." };

  const { data, error: membershipError } = await supabase.from("business_memberships")
    .select("business_id,role,businesses(id,name,business_type,currency_code,timezone)")
    .eq("business_id", businessId).eq("user_id", user.id).eq("status", "active").maybeSingle();
  if (membershipError || !data) return { ok: false, status: 401, error: "Não tem acesso a este negócio." };
  const business = Array.isArray(data.businesses) ? data.businesses[0] : data.businesses;
  if (!business) return { ok: false, status: 401, error: "Negócio não encontrado." };
  return { ok: true, supabase, user, business: { ...business, role: data.role }, authMode: "bearer" };
}
