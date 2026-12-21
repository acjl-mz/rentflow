import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";

export const dynamic = "force-dynamic";
const fields = ["registration_number","make","model","manufacture_year","color","transmission","fuel_type","seats","daily_rate","status","notes"] as const;

function parseVehicle(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => !fields.includes(key as typeof fields[number]))) return null;
  const registration_number = typeof value.registration_number === "string" ? value.registration_number.trim().toUpperCase() : "";
  const make = typeof value.make === "string" ? value.make.trim() : "";
  const model = typeof value.model === "string" ? value.model.trim() : "";
  if (registration_number.length < 3 || registration_number.length > 20 || !make || make.length > 80 || !model || model.length > 80) return null;
  const year = value.manufacture_year == null || value.manufacture_year === "" ? null : Number(value.manufacture_year);
  const seats = value.seats == null || value.seats === "" ? null : Number(value.seats);
  const rate = value.daily_rate == null || value.daily_rate === "" ? null : Number(value.daily_rate);
  if (year !== null && (!Number.isInteger(year) || year < 1950 || year > 2100)) return null;
  if (seats !== null && (!Number.isInteger(seats) || seats < 1 || seats > 100)) return null;
  if (rate !== null && (!Number.isFinite(rate) || rate < 0)) return null;
  const transmission = value.transmission ?? "unknown";
  const fuel_type = value.fuel_type ?? "unknown";
  const status = value.status ?? "available";
  if (!["manual","automatic","unknown"].includes(String(transmission)) || !["petrol","diesel","hybrid","electric","unknown"].includes(String(fuel_type)) || !["available","rented","maintenance","inactive"].includes(String(status))) return null;
  return { registration_number, make, model, manufacture_year: year, color: typeof value.color === "string" ? value.color.trim().slice(0,50) || null : null, transmission: String(transmission), fuel_type: String(fuel_type), seats, daily_rate: rate, status: String(status), notes: typeof value.notes === "string" ? value.notes.trim().slice(0,1000) || null : null };
}
export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  const { data, error: queryError } = await supabase.from("vehicles").select("*").eq("business_id", business.id).order("created_at", { ascending: false });
  if (queryError) return NextResponse.json({ error: "Não foi possível consultar a frota." }, { status: 500 });
  return NextResponse.json({ vehicles: data ?? [], permissions: getBusinessPermissions(business.role) });
}
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canManageFleet) return NextResponse.json({ error: "Sem permissão para gerir a frota." }, { status: 403 });
  let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  const parsed = parseVehicle(body);
  if (!parsed) return NextResponse.json({ error: "Dados da viatura inválidos." }, { status: 422 });
  const { data, error: insertError } = await supabase.from("vehicles").insert({ ...parsed, business_id: business.id }).select("*").single();
  if (insertError) return NextResponse.json({ error: insertError.code === "23505" ? "Já existe uma viatura com essa matrícula neste negócio." : "Não foi possível registar a viatura." }, { status: insertError.code === "23505" ? 409 : 400 });
  return NextResponse.json({ vehicle: data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canManageFleet) return NextResponse.json({ error: "Sem permissão para gerir a frota." }, { status: 403 });
  let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (typeof value.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.id)) return NextResponse.json({ error: "Identificador inválido." }, { status: 422 });
  const allowed = ["id", ...fields];
  if (Object.keys(value).some((key) => !allowed.includes(key))) return NextResponse.json({ error: "Existem campos não permitidos." }, { status: 422 });
  const { data: current, error: readError } = await supabase.from("vehicles").select("*").eq("id", value.id).eq("business_id", business.id).maybeSingle();
  if (readError) return NextResponse.json({ error: "Não foi possível consultar a viatura." }, { status: 500 });
  if (!current) return NextResponse.json({ error: "Viatura não encontrada." }, { status: 404 });
  const merged = Object.fromEntries(fields.map((key) => [key, value[key] === undefined ? current[key] : value[key]]));
  const parsed = parseVehicle(merged);
  if (!parsed) return NextResponse.json({ error: "Dados da viatura inválidos." }, { status: 422 });
  const { data, error: updateError } = await supabase.from("vehicles").update(parsed).eq("id", value.id).eq("business_id", business.id).select("*").maybeSingle();
  if (updateError) return NextResponse.json({ error: updateError.code === "23505" ? "Já existe uma viatura com essa matrícula neste negócio." : "Não foi possível actualizar a viatura." }, { status: updateError.code === "23505" ? 409 : 400 });
  if (!data) return NextResponse.json({ error: "Viatura não encontrada." }, { status: 404 });
  return NextResponse.json({ vehicle: data });
}
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canDeleteFleet) return NextResponse.json({ error: "Sem permissão para remover viaturas." }, { status: 403 });
  const id = request.nextUrl.searchParams.get("id");
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: "Identificador inválido." }, { status: 422 });
  const { data, error: deleteError } = await supabase.from("vehicles").delete().eq("id", id).eq("business_id", business.id).select("id").maybeSingle();
  if (deleteError) return NextResponse.json({ error: deleteError.code === "23503" ? "Não é possível remover uma viatura associada a reservas." : "Não foi possível remover a viatura." }, { status: deleteError.code === "23503" ? 409 : 400 });
  if (!data) return NextResponse.json({ error: "Viatura não encontrada." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
