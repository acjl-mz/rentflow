import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_global_admin");
  if (adminError || isAdmin !== true) {
    return NextResponse.json({ error: "Apenas o Super Admin RentFlow pode consultar a auditoria global." }, { status: 403 });
  }

  const url = new URL(request.url);
  const rawLimit = url.searchParams.get("limit");
  const limit = rawLimit === null ? 100 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
    return NextResponse.json({ error: "Limite inválido; use um inteiro entre 1 e 200." }, { status: 422 });
  }

  const { data, error } = await supabase.rpc("list_platform_configuration_audit", { p_limit: limit });
  if (error) {
    return NextResponse.json({ error: "Não foi possível consultar a auditoria global." }, { status: 500 });
  }

  return NextResponse.json({ entries: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}
