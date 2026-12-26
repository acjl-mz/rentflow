import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_global_admin");
  if (adminError || isAdmin !== true) return NextResponse.json({ error: "Apenas o Super Admin RentFlow pode publicar modelos oficiais." }, { status: 403 });
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: "Identificador inválido." }, { status: 422 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => !["title","body"].includes(key)) ||
      typeof value.title !== "string" || value.title.trim().length < 2 || value.title.trim().length > 180 ||
      typeof value.body !== "string" || value.body.trim().length < 1 || value.body.length > 30000) {
    return NextResponse.json({ error: "Título ou conteúdo inválidos." }, { status: 422 });
  }
  const { data: versionId, error } = await supabase.rpc("publish_rental_contract_template", {
    p_template_id: id, p_title: value.title.trim(), p_body: value.body,
  });
  if (error || !versionId) return NextResponse.json({ error: error?.message ?? "Não foi possível publicar modelo." }, { status: error?.code === "42501" ? 403 : 422 });
  return NextResponse.json({ version_id: versionId }, { status: 201 });
}
