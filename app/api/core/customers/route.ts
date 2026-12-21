import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";

export const dynamic = "force-dynamic";
export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  const { data, error: queryError } = await supabase.from("customers").select("*").eq("business_id", business.id).order("created_at", { ascending: false });
  if (queryError) return NextResponse.json({ error: "Não foi possível consultar os clientes." }, { status: 500 });
  return NextResponse.json({ customers: data ?? [], permissions: getBusinessPermissions(business.role) });
}
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canManageCustomers) return NextResponse.json({ error: "Sem permissão para gerir clientes." }, { status: 403 });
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

function parseCustomer(value: Record<string, unknown>) {
  const allowed = ["full_name","phone","email","document_type","document_number","notes"];
  if (Object.keys(value).some((key) => !allowed.includes(key))) return null;
  const full_name = typeof value.full_name === "string" ? value.full_name.trim() : "";
  if (full_name.length < 2 || full_name.length > 160) return null;
  const email = typeof value.email === "string" && value.email.trim() ? value.email.trim().toLowerCase() : null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return {
    full_name, email,
    phone: typeof value.phone === "string" ? value.phone.trim().slice(0,40) || null : null,
    document_type: typeof value.document_type === "string" ? value.document_type.trim().slice(0,40) || null : null,
    document_number: typeof value.document_number === "string" ? value.document_number.trim().slice(0,80) || null : null,
    notes: typeof value.notes === "string" ? value.notes.trim().slice(0,1000) || null : null,
  };
}
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canManageCustomers) return NextResponse.json({ error: "Sem permissão para gerir clientes." }, { status: 403 });
  let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  if (!getBusinessPermissions(business.role).canManageCustomers) return NextResponse.json({ error: "Sem permissão para gerir clientes." }, { status: 403 });
  const value = body as Record<string, unknown>;
  if (typeof value.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.id)) return NextResponse.json({ error: "Identificador inválido." }, { status: 422 });
  const { data: current, error: readError } = await supabase.from("customers").select("*").eq("id", value.id).eq("business_id", business.id).maybeSingle();
  if (readError) return NextResponse.json({ error: "Não foi possível consultar o cliente." }, { status: 500 });
  if (!current) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
  const allowed = ["id","full_name","phone","email","document_type","document_number","notes"];
  if (Object.keys(value).some((key) => !allowed.includes(key))) return NextResponse.json({ error: "Existem campos não permitidos." }, { status: 422 });
  const merged = {
    full_name: value.full_name ?? current.full_name,
    phone: value.phone === undefined ? current.phone : value.phone,
    email: value.email === undefined ? current.email : value.email,
    document_type: value.document_type === undefined ? current.document_type : value.document_type,
    document_number: value.document_number === undefined ? current.document_number : value.document_number,
    notes: value.notes === undefined ? current.notes : value.notes,
  };
  const parsed = parseCustomer(merged);
  if (!parsed) return NextResponse.json({ error: "Dados do cliente inválidos." }, { status: 422 });
  const { data, error: updateError } = await supabase.from("customers").update(parsed).eq("id", value.id).eq("business_id", business.id).select("*").maybeSingle();
  if (updateError) return NextResponse.json({ error: "Não foi possível actualizar o cliente." }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
  return NextResponse.json({ customer: data });
}
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canDeleteCustomers) return NextResponse.json({ error: "Sem permissão para remover clientes." }, { status: 403 });
  const id = request.nextUrl.searchParams.get("id");
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: "Identificador inválido." }, { status: 422 });
  const { data, error: deleteError } = await supabase.from("customers").delete().eq("id", id).eq("business_id", business.id).select("id").maybeSingle();
  if (deleteError) return NextResponse.json({ error: deleteError.code === "23503" ? "Não é possível remover um cliente associado a reservas." : "Não foi possível remover o cliente." }, { status: deleteError.code === "23503" ? 409 : 400 });
  if (!data) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
