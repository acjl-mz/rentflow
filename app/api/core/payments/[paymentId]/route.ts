import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { isUuid } from "@/lib/core/request-validation";
import { getBusinessPermissions } from "@/lib/core/business-permissions";

export const dynamic = "force-dynamic";
export async function PATCH(request: Request, { params }: { params: Promise<{ paymentId: string }> }) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, business } = context;
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canManagePayments) return NextResponse.json({ error: "Sem permissão para rever pagamentos." }, { status: 403 });
  const { paymentId } = await params;
  if (!isUuid(paymentId)) return NextResponse.json({ error: "Pagamento inválido." }, { status: 422 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => !["status","rejection_reason"].includes(key)) ||
      !["confirmed","rejected"].includes(String(value.status)) ||
      (value.status === "rejected" && (typeof value.rejection_reason !== "string" || value.rejection_reason.trim().length < 5)))
    return NextResponse.json({ error: "Decisão de pagamento inválida." }, { status: 422 });
  const { data, error } = await supabase.rpc("review_rental_payment", {
    p_payment_id: paymentId, p_status: value.status as string,
    p_rejection_reason: typeof value.rejection_reason === "string" ? value.rejection_reason.trim() : null,
  });
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Não foi possível rever o pagamento." }, { status: error?.code === "42501" ? 403 : 422 });
  return NextResponse.json({ payment_id: data, status: value.status }, { headers: { "Cache-Control": "private, no-store" } });
}
