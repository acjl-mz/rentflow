import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  const { data, error: queryError } = await supabase.from("rental_contracts")
    .select("id,business_id,reservation_id,status,contract_number,snapshot,issued_at,current_version,created_at,template_version_id,document_title,document_body,document_hash")
    .eq("business_id", business.id).order("created_at", { ascending: false });
  if (queryError) return NextResponse.json({ error: "Não foi possível consultar os contratos." }, { status: 500 });
  return NextResponse.json({ contracts: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canManageReservations) return NextResponse.json({ error: "Sem permissão para criar contratos." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).length !== 1 || typeof value.reservation_id !== "string" || !isUuid(value.reservation_id)) {
    return NextResponse.json({ error: "Indique uma reserva válida." }, { status: 422 });
  }
  const { data: id, error: createError } = await supabase.rpc("create_rental_contract", {
    p_business_id: business.id, p_reservation_id: value.reservation_id,
  });
  if (createError || !id) {
    const status = createError?.code === "42501" ? 403 : createError?.code === "23505" ? 409 : createError?.code === "P0002" ? 404 : 422;
    return NextResponse.json({ error: createError?.message || "Não foi possível criar o contrato." }, { status });
  }
  const { data: contract, error: readError } = await supabase.from("rental_contracts")
    .select("id,business_id,reservation_id,status,contract_number,snapshot,issued_at,current_version,created_at")
    .eq("id", id).eq("business_id", business.id).single();
  if (readError || !contract) return NextResponse.json({ error: "Contrato criado, mas não foi possível carregar o registo." }, { status: 500 });
  return NextResponse.json({ contract }, { status: 201 });
}
