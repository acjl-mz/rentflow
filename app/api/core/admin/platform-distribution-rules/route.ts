import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function adminContext() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { response: NextResponse.json({ error: "Autenticação necessária." }, { status: 401 }) };
  const { data, error } = await supabase.rpc("is_global_admin");
  if (error || data !== true) return { response: NextResponse.json({ error: "Apenas o Super Admin RentFlow pode gerir a política global." }, { status: 403 }) };
  return { supabase, user };
}

export async function GET() {
  const context = await adminContext();
  if ("response" in context) return context.response;
  const { data, error } = await context.supabase.from("rental_platform_distribution_rules")
    .select("id,currency_code,lessor_share_bps,platform_share_bps,valid_from,valid_until,created_at")
    .order("valid_from", { ascending: false });
  if (error) return NextResponse.json({ error: "Não foi possível consultar regras globais." }, { status: 500 });
  return NextResponse.json({ rules: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const context = await adminContext();
  if ("response" in context) return context.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  const validFrom = typeof value.valid_from === "string" ? value.valid_from : "";
  const validUntil = typeof value.valid_until === "string" ? value.valid_until : null;
  const validFromTime = Date.parse(validFrom);
  const validUntilTime = validUntil === null ? null : Date.parse(validUntil);
  if (Object.keys(value).some((key) => !["currency_code","lessor_share_bps","platform_share_bps","valid_from","valid_until"].includes(key)) ||
      typeof value.currency_code !== "string" || !/^[A-Z]{3}$/.test(value.currency_code) ||
      typeof value.lessor_share_bps !== "number" || !Number.isInteger(value.lessor_share_bps) || typeof value.platform_share_bps !== "number" || !Number.isInteger(value.platform_share_bps) ||
      (value.lessor_share_bps as number) < 0 || (value.platform_share_bps as number) < 0 ||
      (value.lessor_share_bps as number) + (value.platform_share_bps as number) !== 10000 ||
      !Number.isFinite(validFromTime) ||
      (value.valid_until !== null && value.valid_until !== undefined &&
        (validUntil === null || validUntilTime === null || !Number.isFinite(validUntilTime) || validUntilTime <= validFromTime))) {
    return NextResponse.json({ error: "A distribuição deve totalizar 100% e ter período válido." }, { status: 422 });
  }
  const { data, error } = await context.supabase.rpc("create_platform_distribution_rule", {
    p_currency_code: value.currency_code, p_lessor_share_bps: value.lessor_share_bps,
    p_platform_share_bps: value.platform_share_bps, p_valid_from: validFrom,
    p_valid_until: validUntil,
  });
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Não foi possível guardar a política." }, { status: error?.code === "42501" ? 403 : 422 });
  return NextResponse.json({ rule_id: data }, { status: 201 });
}
