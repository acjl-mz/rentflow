import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  const { data, error: queryError } = await supabase.from("rental_contract_templates")
    .select("id,business_id,name,description,status,current_version,created_at,updated_at,rental_contract_template_versions(id,version_number,title,content_hash,published_at)")
    .eq("business_id", business.id).order("updated_at", { ascending: false });
  if (queryError) return NextResponse.json({ error: "Não foi possível consultar os modelos." }, { status: 500 });
  return NextResponse.json({ templates: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!["owner","admin","manager"].includes(business.role)) return NextResponse.json({ error: "Sem permissão para gerir modelos." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => !["name","description"].includes(key)) || typeof value.name !== "string" ||
      value.name.trim().length < 2 || value.name.trim().length > 120 ||
      (value.description !== undefined && value.description !== null && (typeof value.description !== "string" || value.description.length > 1000))) {
    return NextResponse.json({ error: "Nome ou descrição inválidos." }, { status: 422 });
  }
  const { data: id, error: createError } = await supabase.rpc("create_rental_contract_template", {
    p_business_id: business.id, p_name: value.name.trim(), p_description: typeof value.description === "string" ? value.description : null,
  });
  if (createError || !id) return NextResponse.json({ error: createError?.message || "Não foi possível criar o modelo." }, { status: createError?.code === "23505" ? 409 : 422 });
  return NextResponse.json({ id }, { status: 201 });
}
