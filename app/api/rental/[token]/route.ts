import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) return NextResponse.json({ error: "Ligação inválida ou expirada." }, { status: 404 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_rental_customer_portal", { p_token: token });
  if (error || !data) return NextResponse.json({ error: "Ligação inválida ou expirada." }, { status: 404 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store, private" } });
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) return NextResponse.json({ error: "Ligação inválida ou expirada." }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).length !== 2 || typeof value.inspection_id !== "string" || !/^[0-9a-f-]{36}$/i.test(value.inspection_id) || typeof value.reason !== "string" || value.reason.trim().length < 5 || value.reason.length > 3000) {
    return NextResponse.json({ error: "Indique os pontos que pretende rever." }, { status: 422 });
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("request_rental_inspection_review", {
    p_inspection_id: value.inspection_id, p_token: token, p_reason: value.reason.trim(),
  });
  if (error || !data) return NextResponse.json({ error: "Não foi possível abrir o pedido de revisão." }, { status: 422 });
  return NextResponse.json({ review_id: data, message: "Pedido registado. O locador dispõe de 48 horas para actualizar o registo." }, { status: 201 });
}
