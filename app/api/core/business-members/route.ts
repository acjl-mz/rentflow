import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";

export const dynamic = "force-dynamic";
const roles = ["admin", "manager", "operations", "finance", "viewer"] as const;
const statuses = ["active", "suspended", "revoked"] as const;
const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

export async function GET(request: Request) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, business } = context;
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!["owner", "admin"].includes(business.role)) return NextResponse.json({ error: "Sem permissão para consultar a equipa." }, { status: 403 });
  const { data, error } = await supabase.from("business_memberships")
    .select("id,user_id,role,status,created_at,joined_at,profiles(full_name,phone)")
    .eq("business_id", business.id).order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: "Não foi possível carregar os membros." }, { status: 500 });
  return NextResponse.json({ members: data ?? [], currentUserId: context.user.id, canAssignAdmin: business.role === "owner" });
}

export async function PATCH(request: NextRequest) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, business } = context;
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!["owner", "admin"].includes(business.role)) return NextResponse.json({ error: "Sem permissão para gerir a equipa." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => !["user_id", "role", "status"].includes(key)) ||
      !isUuid(value.user_id) ||
      (value.role !== undefined && !(roles as readonly unknown[]).includes(value.role)) ||
      (value.status !== undefined && !(statuses as readonly unknown[]).includes(value.status)) ||
      (value.role === undefined && value.status === undefined)) {
    return NextResponse.json({ error: "Alteração de membro inválida." }, { status: 422 });
  }
  const { error } = await supabase.rpc("manage_business_member", {
    p_business_id: business.id,
    p_user_id: value.user_id,
    p_role: typeof value.role === "string" ? value.role : null,
    p_status: typeof value.status === "string" ? value.status : null,
  });
  if (error) {
    const status = error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 422;
    return NextResponse.json({ error: error.message || "Não foi possível alterar o membro." }, { status });
  }
  return NextResponse.json({ updated: true });
}
