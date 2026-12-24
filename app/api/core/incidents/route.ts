import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";

const INCIDENT_CATEGORIES = ["damage", "accident", "theft", "late_return", "traffic_fine", "mechanical", "documentation", "other"] as const;
const INCIDENT_SEVERITIES = ["low", "medium", "high", "critical"] as const;

export async function GET(request: Request) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, business } = context;
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  const contractId = new URL(request.url).searchParams.get("contract_id");
  if (contractId && !isUuid(contractId)) return NextResponse.json({ error: "Contrato inválido." }, { status: 422 });
  let query = supabase.from("rental_incidents").select("*").eq("business_id", business.id);
  if (contractId) query = query.eq("contract_id", contractId);
  const { data, error } = await query.order("occurred_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Não foi possível consultar ocorrências." }, { status: 500 });
  return NextResponse.json({ incidents: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, business } = context;
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canManageReservations)
    return NextResponse.json({ error: "Sem permissão para registar ocorrências." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => !["contract_id", "inspection_id", "category", "severity", "title", "description", "occurred_at"].includes(key)) ||
      typeof value.contract_id !== "string" || !isUuid(value.contract_id) ||
      !(value.inspection_id === null || value.inspection_id === undefined || (typeof value.inspection_id === "string" && isUuid(value.inspection_id))) ||
      typeof value.category !== "string" || !INCIDENT_CATEGORIES.includes(value.category as typeof INCIDENT_CATEGORIES[number]) ||
      typeof value.severity !== "string" || !INCIDENT_SEVERITIES.includes(value.severity as typeof INCIDENT_SEVERITIES[number]) ||
      typeof value.title !== "string" || value.title.trim().length < 3 || value.title.trim().length > 180 ||
      typeof value.description !== "string" || value.description.trim().length < 5 || value.description.trim().length > 5000 ||
      typeof value.occurred_at !== "string" || Number.isNaN(Date.parse(value.occurred_at)))
    return NextResponse.json({ error: "Dados de ocorrência inválidos." }, { status: 422 });
  const { data, error } = await supabase.rpc("create_rental_incident", {
    p_contract_id: value.contract_id, p_inspection_id: value.inspection_id ?? null,
    p_category: value.category, p_severity: value.severity, p_title: value.title,
    p_description: value.description, p_occurred_at: value.occurred_at,
  });
  if (error || !data) return NextResponse.json({ error: "Não foi possível registar ocorrência." }, { status: 422 });
  return NextResponse.json({ incident_id: data }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
