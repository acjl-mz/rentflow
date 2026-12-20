import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type BusinessType = "individual_owner" | "rental_operator";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("business_memberships")
    .select("business_id, role, status, businesses(id, name, legal_name, business_type, country_code, currency_code, timezone, created_at)")
    .eq("user_id", user.id)
    .eq("status", "active");

  if (error) {
    return NextResponse.json({ error: "Não foi possível consultar os negócios." }, { status: 500 });
  }

  const businesses = (data ?? []).flatMap((membership) => {
    const business = Array.isArray(membership.businesses)
      ? membership.businesses[0]
      : membership.businesses;
    return business ? [{ ...business, role: membership.role }] : [];
  });

  return NextResponse.json({ businesses });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const businessType = input.business_type;

  if (name.length < 2 || name.length > 160) {
    return NextResponse.json({ error: "Nome deve conter entre 2 e 160 caracteres." }, { status: 422 });
  }

  if (businessType !== "individual_owner" && businessType !== "rental_operator") {
    return NextResponse.json({ error: "Tipo de negócio inválido." }, { status: 422 });
  }

  const rpcArgs = {
    p_name: name,
    p_business_type: businessType as BusinessType,
  };

  const { data: businessId, error } = await supabase.rpc("create_business", rpcArgs);

  if (error || !businessId) {
    return NextResponse.json({ error: "Não foi possível criar o negócio." }, { status: 400 });
  }

  return NextResponse.json({ business_id: businessId }, { status: 201 });
}
