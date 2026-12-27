import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";
const roles = ["owner","admin","manager","finance"];

export async function GET(request: Request) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, business } = context;
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canManagePayments) return NextResponse.json({ error: "Sem permissão para consultar dados financeiros." }, { status: 403 });
  const { data: charges, error } = await supabase.from("rental_charges").select("*")
    .eq("business_id", business.id).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Não foi possível consultar cobranças." }, { status: 500 });
  const ids = (charges ?? []).map((item) => item.id);
  const [payments, distributions, rules] = await Promise.all([
    ids.length ? supabase.from("rental_payment_transactions").select("*").eq("business_id", business.id).in("charge_id", ids).order("created_at", { ascending: false }) : Promise.resolve({ data: [], error: null }),
    ids.length ? supabase.from("rental_payment_distributions").select("*").eq("business_id", business.id).in("charge_id", ids) : Promise.resolve({ data: [], error: null }),
    supabase.from("rental_platform_distribution_rules").select("id,currency_code,lessor_share_bps,platform_share_bps,valid_from,valid_until").order("valid_from", { ascending: false }),
  ]);
  if (payments.error || distributions.error || rules.error) return NextResponse.json({ error: "Não foi possível carregar o detalhe financeiro." }, { status: 500 });
  const paymentRows = payments.data ?? [];
  const paymentIds = paymentRows.map((payment) => payment.id);
  const { data: proofData, error: proofError } = paymentIds.length
    ? await supabase.from("rental_payment_proofs").select("id,payment_transaction_id,media_type,file_size_bytes,uploaded_at,storage_path").eq("business_id", business.id).in("payment_transaction_id", paymentIds)
    : { data: [], error: null };
  if (proofError) return NextResponse.json({ error: "Não foi possível consultar comprovativos." }, { status: 500 });
  const proofRows = await Promise.all((proofData ?? []).map(async (proof) => {
    const { data } = await supabase.storage.from("rentflow-payment-proofs").createSignedUrl(proof.storage_path, 300);
    return { ...proof, signed_url: data?.signedUrl ?? null };
  }));
  return NextResponse.json({
    charges: (charges ?? []).map((charge) => {
      const chargePayments = paymentRows.filter((payment) => payment.charge_id === charge.id);
      const paidAmount = chargePayments.filter((payment) => payment.status === "confirmed").reduce((sum, payment) => sum + Number(payment.amount), 0);
      const pendingAmount = chargePayments.filter((payment) => ["proof_submitted", "under_review"].includes(payment.status)).reduce((sum, payment) => sum + Number(payment.amount), 0);
      return {
        ...charge,
        paid_amount: Number(paidAmount.toFixed(2)),
        pending_amount: Number(pendingAmount.toFixed(2)),
        outstanding_amount: Number(Math.max(0, Number(charge.amount) - paidAmount - pendingAmount).toFixed(2)),
        payments: chargePayments.map((payment) => ({
          ...payment,
          distributions: (distributions.data ?? []).filter((line) => line.payment_transaction_id === payment.id),
          proofs: proofRows.filter((proof) => proof.payment_transaction_id === payment.id).map(({ storage_path: _path, ...proof }) => proof),
        })),
      };
    }),
    rules: rules.data ?? [],
  }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  const { supabase, business } = context;
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!roles.includes(business.role) || !getBusinessPermissions(business.role).canManagePayments)
    return NextResponse.json({ error: "Sem permissão para criar cobranças." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
  const value = body as Record<string, unknown>;
  const allowed = ["contract_id","charge_type","description","amount","due_at"];
  if (Object.keys(value).some((key) => !allowed.includes(key)) ||
      typeof value.contract_id !== "string" || !isUuid(value.contract_id) ||
      !["rental","extension","additional","guarantee"].includes(String(value.charge_type)) ||
      typeof value.description !== "string" || value.description.trim().length < 3 || value.description.trim().length > 500 ||
      typeof value.amount !== "number" || !Number.isFinite(value.amount) || value.amount <= 0 ||
      (value.due_at !== undefined && value.due_at !== null && (typeof value.due_at !== "string" || Number.isNaN(Date.parse(value.due_at)))))
    return NextResponse.json({ error: "Dados da cobrança inválidos." }, { status: 422 });
  const { data, error } = await supabase.rpc("create_rental_charge", {
    p_business_id: business.id, p_contract_id: value.contract_id, p_charge_type: value.charge_type as string,
    p_description: value.description.trim(), p_amount: value.amount, p_due_at: (value.due_at as string | null | undefined) ?? null,
  });
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Não foi possível criar cobrança." }, { status: error?.code === "42501" ? 403 : 422 });
  return NextResponse.json({ charge_id: data }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
