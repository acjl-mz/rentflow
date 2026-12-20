import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, phone, avatar_path, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Não foi possível consultar o perfil." }, { status: 500 });
  }

  return NextResponse.json({ profile: data, email: user.email });
}

export async function PATCH(request: NextRequest) {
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

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const allowed = new Set(["full_name", "phone"]);
  if (Object.keys(input).some((key) => !allowed.has(key))) {
    return NextResponse.json({ error: "O pedido contém campos não permitidos." }, { status: 422 });
  }

  const update: { full_name?: string | null; phone?: string | null } = {};
  if ("full_name" in input) {
    if (typeof input.full_name !== "string" || input.full_name.trim().length < 2 || input.full_name.trim().length > 160) {
      return NextResponse.json({ error: "O nome deve conter entre 2 e 160 caracteres." }, { status: 422 });
    }
    update.full_name = input.full_name.trim();
  }
  if ("phone" in input) {
    if (input.phone !== null && (typeof input.phone !== "string" || input.phone.trim().length > 30)) {
      return NextResponse.json({ error: "Telefone inválido." }, { status: 422 });
    }
    update.phone = typeof input.phone === "string" ? input.phone.trim() || null : null;
  }
  if (!Object.keys(update).length) {
    return NextResponse.json({ error: "Nenhum campo para actualizar." }, { status: 422 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(update)
    .eq("id", user.id)
    .select("id, full_name, phone, avatar_path, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: "Não foi possível actualizar o perfil." }, { status: 400 });
  }

  return NextResponse.json({ profile: data });
}
