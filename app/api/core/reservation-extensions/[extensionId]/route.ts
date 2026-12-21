import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { isUuid } from "@/lib/core/request-validation";
import { getBusinessPermissions } from "@/lib/core/business-permissions";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ extensionId: string }> }) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canDecideExtensions) return NextResponse.json({ error: "Sem permissão para decidir extensões." }, { status: 403 });
  const { extensionId } = await params;
  if (!isUuid(extensionId)) return NextResponse.json({ error: "Pedido inválido." }, { status: 422 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((key) => !["decision", "decision_note"].includes(key)) ||
      !["approve", "reject"].includes(String(value.decision)) ||
      (value.decision_note !== undefined && typeof value.decision_note !== "string")) {
    return NextResponse.json({ error: "Decisão inválida." }, { status: 422 });
  }
  const { data: ownedExtension, error: ownershipError } = await supabase.from("reservation_extensions")
    .select("id").eq("id", extensionId).eq("business_id", business.id).maybeSingle();
  if (ownershipError) return NextResponse.json({ error: "Não foi possível validar o negócio do pedido." }, { status: 500 });
  if (!ownedExtension) return NextResponse.json({ error: "Pedido de extensão não encontrado neste negócio." }, { status: 404 });

  const { data: extension, error } = await supabase.rpc("decide_reservation_extension", {
    p_extension_id: extensionId,
    p_decision: value.decision as string,
    p_decision_note: typeof value.decision_note === "string" ? value.decision_note.slice(0, 1000) : null,
  });
  if (error || !extension) {
    const code = error?.code;
    const status = code === "42501" ? 403 : code === "P0002" ? 404 : code === "23P01" || code === "40001" ? 409 : 422;
    return NextResponse.json({ error: code === "23P01" ? "A extensão cria conflito com outra reserva." : error?.message || "Não foi possível decidir a extensão." }, { status });
  }
  const { data } = await supabase.from("reservation_extensions")
    .select("id,reservation_id,requested_end_at,status,decision_note,additional_days,additional_amount,decided_at")
    .eq("id", extensionId).eq("business_id", business.id).maybeSingle();
  if (!data) return NextResponse.json({ error: "Decisão registada; não foi possível carregar o resultado." }, { status: 500 });
  return NextResponse.json({ extension: data });
}
