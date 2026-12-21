import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";

export const dynamic = "force-dynamic";
export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  const { data, error: queryError } = await supabase.from("customers").select("*").eq("business_id", business.id).order("created_at", { ascending: false });
  if (queryError) return NextResponse.json({ error: "Não foi possível consultar os clientes." }, { status: 500 });
  return NextResponse.json({ customers: data ?? [] });
}
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados do cliente inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  const allowed = ["full_name","phone","email","document_type","document_number","notes"];
  if (Object.keys(value).some((key) => !allowed.includes(key))) return NextResponse.json({ error: "Existem campos não permitidos." }, { status: 422 });
  const full_name = typeof value.full_name === "string" ? value.full_name.trim() : "";
  if (full_name.length < 2 || full_name.length > 160) return NextResponse.json({ error: "O nome deve ter entre 2 e 160 caracteres." }, { status: 422 });
  const email = typeof value.email === "string" && value.email.trim() ? value.email.trim().toLowerCase() : null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Email inválido." }, { status: 422 });
  const { data, error: insertError } = await supabase.from("customers").insert({
    business_id: business.id, full_name, email,
    phone: typeof value.phone === "string" ? value.phone.trim().slice(0,40) || null : null,
    document_type: typeof value.document_type === "string" ? value.document_type.trim().slice(0,40) || null : null,
    document_number: typeof value.document_number === "string" ? value.document_number.trim().slice(0,80) || null : null,
    notes: typeof value.notes === "string" ? value.notes.trim().slice(0,1000) || null : null,
  }).select("*").single();
  if (insertError) return NextResponse.json({ error: "Não foi possível registar o cliente." }, { status: 400 });
  return NextResponse.json({ customer: data }, { status: 201 });
}
