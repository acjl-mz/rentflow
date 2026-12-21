import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { isUuid } from "@/lib/core/request-validation";
import { canTransitionReservation } from "@/lib/core/reservation-transition";
import { getBusinessPermissions } from "@/lib/core/business-permissions";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }

  const business = await getActiveBusiness();
  if (!business) {
    return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  }

  if (!getBusinessPermissions(business.role).canManageReservations) return NextResponse.json({ error: "Sem permissão para gerir reservas." }, { status: 403 });
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Identificador de reserva inválido." }, { status: 422 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  }

  const entries = Object.entries(body);
  if (entries.length !== 1 || entries[0][0] !== "status") {
    return NextResponse.json({ error: "Apenas a alteração do estado é permitida." }, { status: 422 });
  }

  const nextStatus = entries[0][1];
  if (typeof nextStatus !== "string" ||
      !["confirmed", "cancelled", "completed"].includes(nextStatus)) {
    return NextResponse.json({ error: "Estado de reserva inválido." }, { status: 422 });
  }

  const { data: current, error: readError } = await supabase
    .from("reservations")
    .select("id, status")
    .eq("id", id)
    .eq("business_id", business.id)
    .maybeSingle();

  if (readError) {
    return NextResponse.json({ error: "Não foi possível consultar a reserva." }, { status: 500 });
  }
  if (!current) {
    return NextResponse.json({ error: "Reserva não encontrada." }, { status: 404 });
  }
  if (!canTransitionReservation(current.status, nextStatus)) {
    return NextResponse.json({ error: "Transição de estado não permitida." }, { status: 409 });
  }

  const { data, error } = await supabase
    .from("reservations")
    .update({ status: nextStatus })
    .eq("id", id)
    .eq("business_id", business.id)
    .eq("status", current.status)
    .select("id, status")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Não foi possível alterar a reserva." }, { status: 422 });
  }
  if (!data) {
    return NextResponse.json({ error: "A reserva foi alterada por outra operação. Actualize a página." }, { status: 409 });
  }

  return NextResponse.json({ reservation: data });
}
