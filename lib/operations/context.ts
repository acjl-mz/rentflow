import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";

export async function getOperationsContext() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { supabase, user: null, business: null, response: { error: "Autenticação necessária.", status: 401 } as const };
  const business = await getActiveBusiness();
  if (!business) return { supabase, user, business: null, response: { error: "Seleccione um negócio activo.", status: 409 } as const };
  if (!["owner", "admin", "manager", "operations"].includes(business.role)) {
    return { supabase, user, business, response: { error: "Não tem permissões para operações.", status: 403 } as const };
  }
  return { supabase, user, business, response: null };
}
