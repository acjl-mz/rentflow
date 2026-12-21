import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  const reservationId = request.nextUrl.searchParams.get("reservation_id");
  if (!reservationId || !isUuid(reservationId)) return NextResponse.json({ error: "Reserva inválida." }, { status: 422 });
  const { data, error } = await supabase.from("reservation_extensions")
    .select("id,reservation_id,requested_end_at,reason,status,decision_note,additional_days,additional_amount,created_at")
    .eq("business_id", business.id).eq("reservation_id", reservationId).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Não foi possível consultar extensões." }, { status: 500 });
  return NextResponse.json({ extensions: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => !["reservation_id", "requested_end_at", "reason"].includes(key)) ||
      typeof value.reservation_id !== "string" || !isUuid(value.reservation_id) ||
      typeof value.requested_end_at !== "string" ||
      (value.reason !== undefined && typeof value.reason !== "string")) return NextResponse.json({ error: "Dados do pedido inválidos." }, { status: 422 });
  if (!/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d{1,3})?)?(?:Z|[+-]\\d{2}:\\d{2})$/.test(value.requested_end_at)) {
    return NextResponse.json({ error: "A data pretendida deve incluir fuso horário." }, { status: 422 });
  }
  const requestedEnd = new Date(value.requested_end_at);
  if (!Number.isFinite(requestedEnd.getTime())) return NextResponse.json({ error: "Data pretendida inválida." }, { status: 422 });
  const reason = typeof value.reason === "string" ? value.reason.trim().slice(0, 1000) || null : null;

  const { data: reservation } = await supabase.from("reservations")
    .select("id,end_at,status").eq("id", value.reservation_id).eq("business_id", business.id).maybeSingle();
  if (!reservation) return NextResponse.json({ error: "Reserva não encontrada." }, { status: 404 });
  if (reservation.status !== "confirmed" || requestedEnd <= new Date(reservation.end_at)) {
    return NextResponse.json({ error: "A extensão exige uma reserva confirmada e uma data posterior ao fim actual." }, { status: 422 });
  }
  const { data: pending } = await supabase.from("reservation_extensions").select("id")
    .eq("business_id", business.id).eq("reservation_id", reservation.id).eq("status", "pending").maybeSingle();
  if (pending) return NextResponse.json({ error: "Já existe um pedido de extensão pendente." }, { status: 409 });

  const { data, error } = await supabase.from("reservation_extensions").insert({
    business_id: business.id, reservation_id: reservation.id,
    requested_end_at: requestedEnd.toISOString(), reason, requested_by: user.id,
  }).select("id,reservation_id,requested_end_at,reason,status,created_at").single();
  if (error) return NextResponse.json({
    error: error.code === "23505"
      ? "Já existe um pedido de extensão pendente para esta reserva."
      : "Não foi possível registar o pedido de extensão.",
  }, { status: error.code === "23505" ? 409 : 400 });
  return NextResponse.json({ extension: data }, { status: 201 });
}
