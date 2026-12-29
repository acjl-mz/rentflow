import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function adminContext() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { response: NextResponse.json({ error: "Autenticação necessária." }, { status: 401 }) };
  const { data, error } = await supabase.rpc("is_global_admin");
  if (error || data !== true) return { response: NextResponse.json({ error: "Apenas o Super Admin RentFlow pode gerir modelos oficiais." }, { status: 403 }) };
  return { supabase, user };
}

export async function GET() {
  const context = await adminContext();
  if ("response" in context) return context.response;
  const { data, error } = await context.supabase.from("rental_contract_templates")
    .select("id,name,description,status,current_version,created_at,updated_at")
    .is("business_id", null).order("updated_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Não foi possível consultar os modelos oficiais." }, { status: 500 });
  const templateIds = (data ?? []).map((template) => template.id);
  const { data: versions, error: versionsError } = templateIds.length
    ? await context.supabase.from("rental_contract_template_versions")
        .select("id,template_id,version_number,title,published_at,content_hash")
        .is("business_id", null).in("template_id", templateIds)
        .order("version_number", { ascending: false })
    : { data: [], error: null };
  if (versionsError) return NextResponse.json({ error: "Não foi possível consultar as versões oficiais." }, { status: 500 });
  type OfficialTemplateVersion = { id: string; template_id: string; version_number: number; title: string; published_at: string | null; content_hash: string | null };
  const versionsByTemplate = new Map<string, OfficialTemplateVersion[]>();
  for (const version of (versions ?? []) as OfficialTemplateVersion[]) {
    const current = versionsByTemplate.get(version.template_id) ?? [];
    current.push(version);
    versionsByTemplate.set(version.template_id, current);
  }
  const templates = (data ?? []).map((template) => ({
    ...template,
    rental_contract_template_versions: versionsByTemplate.get(template.id) ?? [],
  }));
  return NextResponse.json({ templates }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const context = await adminContext();
  if ("response" in context) return context.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => !["name","description"].includes(key)) ||
      typeof value.name !== "string" || value.name.trim().length < 2 || value.name.trim().length > 120 ||
      (value.description !== undefined && value.description !== null && (typeof value.description !== "string" || value.description.length > 1000))) {
    return NextResponse.json({ error: "Nome ou descrição inválidos." }, { status: 422 });
  }
  // System templates are global: business_id must be SQL NULL, never a sentinel UUID.
  const { data, error } = await context.supabase.rpc("create_rental_contract_template", {
    p_business_id: null, p_name: value.name.trim(), p_description: typeof value.description === "string" ? value.description : "",
  });
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Não foi possível criar modelo oficial." }, { status: error?.code === "42501" ? 403 : 422 });
  return NextResponse.json({ id: data }, { status: 201 });
}
