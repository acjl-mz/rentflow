import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

const ACTIVE_BUSINESS_COOKIE = "rentflow_active_business";

export async function getActiveBusiness() {
  const cookieStore = await cookies();
  const businessId = cookieStore.get(ACTIVE_BUSINESS_COOKIE)?.value;
  if (!businessId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(businessId)) {
    return null;
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;

  const { data, error } = await supabase
    .from("business_memberships")
    .select("business_id, role, businesses(id, name, business_type, currency_code, timezone)")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (error || !data) return null;
  const business = Array.isArray(data.businesses) ? data.businesses[0] : data.businesses;
  return business ? { ...business, role: data.role } : null;
}

export const activeBusinessCookieName = ACTIVE_BUSINESS_COOKIE;
