import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });

  const [fleet, available, customers, pending, confirmed, upcoming, rented, maintenance, inactive] = await Promise.all([
    supabase.from("vehicles").select("id", { count: "exact", head: true }).eq("business_id", business.id),
    supabase.from("vehicles").select("id", { count: "exact", head: true }).eq("business_id", business.id).eq("status", "available"),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("business_id", business.id),
    supabase.from("reservations").select("id", { count: "exact", head: true }).eq("business_id", business.id).eq("status", "pending"),
    supabase.from("reservations").select("id", { count: "exact", head: true }).eq("business_id", business.id).eq("status", "confirmed"),
    supabase.from("reservations").select("id,start_at,end_at,status,total_amount,currency_code,vehicles(registration_number,make,model),customers(full_name)").eq("business_id", business.id).in("status", ["pending", "confirmed"]).gte("end_at", new Date().toISOString()).order("start_at", { ascending: true }).limit(6),
    supabase.from("vehicles").select("id", { count: "exact", head: true }).eq("business_id", business.id).eq("status", "rented"),
    supabase.from("vehicles").select("id", { count: "exact", head: true }).eq("business_id", business.id).eq("status", "maintenance"),
    supabase.from("vehicles").select("id", { count: "exact", head: true }).eq("business_id", business.id).eq("status", "inactive"),
  ]);
  const failure = [fleet, available, customers, pending, confirmed, upcoming, rented, maintenance, inactive].find((result) => result.error);
  if (failure) return NextResponse.json({ error: "Não foi possível carregar os indicadores do negócio." }, { status: 500 });

  return NextResponse.json({ metrics: {
    vehicles: fleet.count ?? 0,
    available_vehicles: available.count ?? 0,
    customers: customers.count ?? 0,
    pending_reservations: pending.count ?? 0,
    confirmed_reservations: confirmed.count ?? 0,
    upcoming_reservations: upcoming.data ?? [],
    vehicle_status: { available: available.count ?? 0, rented: rented.count ?? 0, maintenance: maintenance.count ?? 0, inactive: inactive.count ?? 0 },
  } });
}
