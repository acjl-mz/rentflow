import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canManageReservations) return NextResponse.json({ error: "Sem permissão para emitir contratos." }, { status: 403 });
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: "Identificador de contrato inválido." }, { status: 422 });
  const { data: contract, error: lookupError } = await supabase.from("rental_contracts")
    .select("id").eq("id", id).eq("business_id", business.id).maybeSingle();
  if (lookupError) return NextResponse.json({ error: "Não foi possível consultar o contrato." }, { status: 500 });
  if (!contract) return NextResponse.json({ error: "Contrato não encontrado." }, { status: 404 });
  let value: Record<string, unknown> = {};
  try { const raw = await request.text(); if (raw) { const parsed: unknown = JSON.parse(raw); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid"); value = parsed as Record<string, unknown>; } }
  catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (Object.keys(value).some((key) => key !== "template_version_id") ||
      (value.template_version_id !== undefined && (typeof value.template_version_id !== "string" || !isUuid(value.template_version_id)))) {
    return NextResponse.json({ error: "Versão de modelo inválida." }, { status: 422 });
  }
  const { data: versionId, error: issueError } = value.template_version_id
    ? await supabase.rpc("issue_rental_contract_from_template", { p_contract_id: id, p_template_version_id: value.template_version_id })
    : await supabase.rpc("issue_rental_contract", { p_contract_id: id });
  if (issueError || !versionId) {
    const status = issueError?.code === "42501" ? 403 : issueError?.code === "P0002" ? 404 : 409;
    return NextResponse.json({ error: issueError?.message || "Não foi possível emitir o contrato." }, { status });
  }
  return NextResponse.json({ issued: true, version_id: versionId });
}
