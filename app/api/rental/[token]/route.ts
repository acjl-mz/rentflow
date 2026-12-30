import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const privateHeaders = { "Cache-Control": "no-store, private" };

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) return NextResponse.json({ error: "Ligação inválida ou expirada." }, { status: 404, headers: privateHeaders });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_rental_customer_portal", { p_token: token });
  if (error || !data) return NextResponse.json({ error: "Ligação inválida ou expirada." }, { status: 404, headers: privateHeaders });
  return NextResponse.json(data, { headers: privateHeaders });
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) return NextResponse.json({ error: "Ligação inválida ou expirada." }, { status: 404, headers: privateHeaders });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400, headers: privateHeaders });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 422, headers: privateHeaders });
  }

  const value = body as Record<string, unknown>;
  if (
    Object.keys(value).length !== 2 ||
    !isUuid(value.inspection_id) ||
    typeof value.reason !== "string" ||
    value.reason.trim().length < 5 ||
    value.reason.length > 3000
  ) {
    return NextResponse.json({ error: "Indique os pontos que pretende rever." }, { status: 422, headers: privateHeaders });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("request_rental_inspection_review", {
    p_inspection_id: value.inspection_id,
    p_token: token,
    p_reason: value.reason.trim(),
  });

  if (error) {
    // Keep invalid/expired bearer links indistinguishable from unknown inspections.
    if (error.code === "42501" || error.code === "P0002") {
      return NextResponse.json({ error: "Ligação inválida ou expirada." }, { status: 404, headers: privateHeaders });
    }
    if (error.code === "23505") {
      return NextResponse.json({ error: "Já existe um pedido de revisão em curso para este registo." }, { status: 409, headers: privateHeaders });
    }
    if (error.code === "22023") {
      return NextResponse.json({ error: "Os dados do pedido de revisão não são válidos para este registo." }, { status: 422, headers: privateHeaders });
    }
    return NextResponse.json({ error: "Não foi possível abrir o pedido de revisão." }, { status: 500, headers: privateHeaders });
  }

  if (!data) {
    return NextResponse.json({ error: "Não foi possível confirmar o pedido de revisão." }, { status: 500, headers: privateHeaders });
  }

  return NextResponse.json(
    { review_id: data, message: "Pedido registado. O locador dispõe de 48 horas para actualizar o registo." },
    { status: 201, headers: privateHeaders },
  );
}
