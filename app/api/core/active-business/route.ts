import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness, activeBusinessCookieName } from "@/lib/auth/business-context";

export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }

  const business = await getActiveBusiness();
  return NextResponse.json({
    active_business_id: business?.id ?? null,
    business: business ?? null,
  });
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

  const businessId = body && typeof body === "object"
    ? (body as Record<string, unknown>).business_id
    : null;
  if (typeof businessId !== "string" || !UUID_PATTERN.test(businessId)) {
    return NextResponse.json({ error: "Negócio inválido." }, { status: 422 });
  }

  const { data, error } = await supabase
    .from("business_memberships")
    .select("business_id")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: "Não tem acesso a este negócio." }, { status: 403 });
  }

  const response = NextResponse.json({ active_business_id: businessId });
  response.cookies.set(activeBusinessCookieName, businessId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

export async function DELETE() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }

  const response = NextResponse.json({ active_business_id: null });
  response.cookies.set(activeBusinessCookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
