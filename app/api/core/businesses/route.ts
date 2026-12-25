import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { parseCreateBusiness } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, user } = context;

  const { data, error } = await supabase.from("business_memberships")
    .select("business_id, role, status, businesses(id, name, legal_name, business_type, country_code, currency_code, timezone, created_at)")
    .eq("user_id", user.id).eq("status", "active");
  if (error) return NextResponse.json({ error: "Não foi possível consultar os negócios." }, { status: 500 });

  const businesses = (data ?? []).flatMap((membership) => {
    const business = Array.isArray(membership.businesses) ? membership.businesses[0] : membership.businesses;
    if (!business) return [];
    // Keep the web workspace contract and the native app's nested display
    // shape in one tenant-scoped projection. Do not expose legal or audit data.
    return [{
      id: business.id,
      business_id: membership.business_id,
      name: business.name,
      business_type: business.business_type,
      currency_code: business.currency_code,
      timezone: business.timezone,
      role: membership.role,
      businesses: { name: business.name },
    }];
  });
  return NextResponse.json({ businesses });
}

export async function POST(request: NextRequest) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase } = context;

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }

  const parsed = parseCreateBusiness(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });

  const { data: businessId, error } = await supabase.rpc("create_business", {
    p_name: parsed.value.name,
    p_business_type: parsed.value.business_type,
  });
  if (error || !businessId) { console.error("RentFlow create_business failed", { code: error?.code, message: error?.message, details: error?.details, hint: error?.hint }); return NextResponse.json({ error: "Não foi possível criar o negócio.", code: error?.code ?? null }, { status: error?.code === "42501" ? 403 : 400 }); }
  return NextResponse.json({ business_id: businessId }, { status: 201 });
}
