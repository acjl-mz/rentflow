import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";

export const dynamic = "force-dynamic";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function validate(body: unknown) {
  if (!isRecord(body)) return null;
  const allowed = ["name", "legal_name", "business_type", "country_code", "currency_code", "timezone"];
  if (Object.keys(body).length === 0 || Object.keys(body).some((key) => !allowed.includes(key))) return null;
  const name = body.name === undefined ? undefined : typeof body.name === "string" ? body.name.trim() : null;
  const legalName = body.legal_name === undefined ? undefined : body.legal_name === null ? null : typeof body.legal_name === "string" ? body.legal_name.trim() : null;
  const type = body.business_type;
  const country = body.country_code === undefined ? undefined : typeof body.country_code === "string" ? body.country_code.trim().toUpperCase() : null;
  const currency = body.currency_code === undefined ? undefined : typeof body.currency_code === "string" ? body.currency_code.trim().toUpperCase() : null;
  const timezone = body.timezone;
  if (name === null || (name !== undefined && (name.length < 2 || name.length > 160))) return null;
  if (body.legal_name !== undefined && legalName !== null && (typeof legalName !== "string" || legalName.length > 180)) return null;
  if (type !== undefined && type !== "individual_owner" && type !== "rental_operator") return null;
  if (country === null || (country !== undefined && !/^[A-Z]{2}$/.test(country))) return null;
  if (currency === null || (currency !== undefined && !/^[A-Z]{3}$/.test(currency))) return null;
  if (timezone !== undefined) {
    if (typeof timezone !== "string" || timezone.length > 80) return null;
    try { new Intl.DateTimeFormat("en", { timeZone: timezone }); } catch { return null; }
  }
  return {
    name: name ?? null,
    legal_name: legalName ?? null,
    business_type: type ?? null,
    country_code: country ?? null,
    currency_code: currency ?? null,
    timezone: timezone ?? null,
  };
}

export async function GET(request: Request) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, business } = context;
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  const { data, error } = await supabase.from("businesses")
    .select("id,name,legal_name,business_type,country_code,currency_code,timezone,created_at,updated_at")
    .eq("id", business.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Não foi possível carregar o perfil empresarial." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Negócio não encontrado." }, { status: 404 });
  return NextResponse.json({ business: data, canManage: ["owner", "admin"].includes(business.role) });
}

export async function PATCH(request: NextRequest) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, business } = context;
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!["owner", "admin"].includes(business.role)) return NextResponse.json({ error: "Apenas o proprietário ou administrador pode alterar as configurações empresariais." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  const patch = validate(body);
  if (!patch) return NextResponse.json({ error: "Dados empresariais inválidos. Verifique os campos e tente novamente." }, { status: 422 });

  // Merge partial PATCH input with the current business record before calling
  // the all-fields RPC. Omitted fields must never be converted to SQL NULL.
  const { data: current, error: readError } = await supabase.from("businesses")
    .select("name,legal_name,business_type,country_code,currency_code,timezone")
    .eq("id", business.id).maybeSingle();
  if (readError) return NextResponse.json({ error: "Não foi possível consultar as configurações actuais." }, { status: 500 });
  if (!current) return NextResponse.json({ error: "Negócio não encontrado." }, { status: 404 });

  const merged = {
    name: patch.name ?? current.name,
    legal_name: patch.legal_name === null && Object.prototype.hasOwnProperty.call(body, "legal_name") ? null : patch.legal_name ?? current.legal_name,
    business_type: patch.business_type ?? current.business_type,
    country_code: patch.country_code ?? current.country_code,
    currency_code: patch.currency_code ?? current.currency_code,
    timezone: patch.timezone ?? current.timezone,
  };
  const { data, error } = await supabase.rpc("update_business_settings", {
    p_business_id: business.id,
    p_name: merged.name,
    p_legal_name: merged.legal_name,
    p_business_type: merged.business_type,
    p_country_code: merged.country_code,
    p_currency_code: merged.currency_code,
    p_timezone: merged.timezone,
  });
  if (error) {
    const status = error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 422;
    return NextResponse.json({ error: error.message || "Não foi possível guardar as configurações empresariais." }, { status });
  }
  return NextResponse.json({ business: data });
}
