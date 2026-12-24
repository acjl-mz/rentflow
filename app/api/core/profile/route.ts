import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { parseProfileUpdate } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, user } = context;

  const { data, error } = await supabase.from("profiles")
    .select("id, full_name, phone, avatar_path, created_at, updated_at")
    .eq("id", user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Não foi possível consultar o perfil." }, { status: 500 });
  return NextResponse.json({ profile: data, email: user.email });
}

export async function PATCH(request: NextRequest) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, user } = context;

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }

  const parsed = parseProfileUpdate(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });

  const { data, error } = await supabase.from("profiles").update(parsed.value)
    .eq("id", user.id)
    .select("id, full_name, phone, avatar_path, updated_at")
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Não foi possível actualizar o perfil." }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Perfil não encontrado." }, { status: 404 });
  return NextResponse.json({ profile: data });
}
