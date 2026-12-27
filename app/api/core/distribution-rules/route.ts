import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  if (!context.business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(context.business.role).canManagePayments) {
    return NextResponse.json({ error: "Sem permissão para consultar regras financeiras." }, { status: 403 });
  }
  const { data, error } = await context.supabase.from("rental_platform_distribution_rules")
    .select("id,currency_code,lessor_share_bps,platform_share_bps,valid_from,valid_until,created_at")
    .order("valid_from", { ascending: false });
  if (error) return NextResponse.json({ error: "Não foi possível consultar a política da plataforma." }, { status: 500 });
  return NextResponse.json({ rules: data ?? [], policy_owner: "RentFlow" }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST() {
  return NextResponse.json({ error: "A comissão é definida exclusivamente pela administração global do RentFlow." }, { status: 403 });
}
