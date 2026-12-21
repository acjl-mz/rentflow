import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { isUuid } from "@/lib/core/request-validation";
import { canTransitionReservation } from "@/lib/core/reservation-transition";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { parseZonedDateTime } from "@/lib/core/operational-validation";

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

  const value = body as Record<string, unknown>;
  if (Object.keys(value).length === 1 && "status" in value) {
    const nextStatus = value.status;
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

  const allowed = ["vehicle_id", "customer_id", "start_at", "end_at"];
  if (Object.keys(value).some((key) => !allowed.includes(key)) ||
      typeof value.vehicle_id !== "string" || !isUuid(value.vehicle_id) ||
      (value.customer_id !== undefined && value.customer_id !== null &&
        (typeof value.customer_id !== "string" || !isUuid(value.customer_id))) ||
      typeof value.start_at !== "string" || typeof value.end_at !== "string") {
    return NextResponse.json({ error: "Para editar, indique viatura, cliente e período válidos." }, { status: 422 });
  }
  const startAt = parseZonedDateTime(value.start_at);
  const endAt = parseZonedDateTime(value.end_at);
  if (!startAt || !endAt || new Date(endAt) <= new Date(startAt)) {
    return NextResponse.json({ error: "O período da reserva é inválido." }, { status: 422 });
  }
  const { data: updatedId, error: updateError } = await supabase.rpc("update_pending_reservation", {
    p_business_id: business.id,
    p_reservation_id: id,
    p_vehicle_id: value.vehicle_id,
    p_customer_id: value.customer_id ?? null,
    p_start_at: startAt,
    p_end_at: endAt,
  });
  if (updateError || !updatedId) {
    const code = updateError?.code;
    const status = code === "42501" ? 403 : code === "P0002" ? 404 : code === "23P01" || code === "40001" ? 409 : 422;
    return NextResponse.json({ error: code === "23P01" ? "A viatura já tem uma reserva neste período." : updateError?.message || "Não foi possível actualizar a reserva.", code: code ?? null }, { status });
  }
  const { data: reservation, error: readUpdatedError } = await supabase.from("reservations")
    .select("id,vehicle_id,customer_id,start_at,end_at,status,daily_rate_snapshot,billable_days,total_amount,currency_code,notes,vehicles(registration_number,make,model),customers(full_name)")
    .eq("id", id).eq("business_id", business.id).single();
  if (readUpdatedError || !reservation) return NextResponse.json({ error: "Reserva actualizada, mas não foi possível carregar o registo." }, { status: 500 });
  return NextResponse.json({ reservation });
}
