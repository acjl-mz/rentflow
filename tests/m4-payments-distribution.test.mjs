import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const migration = read("../supabase/migrations/20261225100000_m4_payments_distribution.sql");
const dbContract = read("../supabase/tests/rentflow_m4_payment_contract.sql");
const chargesApi = read("../app/api/core/charges/route.ts");
const rulesApi = read("../app/api/core/distribution-rules/route.ts");
const reviewApi = read("../app/api/core/payments/[paymentId]/route.ts");
const distributionApi = read("../app/api/core/payments/[paymentId]/distribution/route.ts");
const customerApi = read("../app/api/rental/[token]/payments/route.ts");
const manager = read("../components/workspace/payment-manager.tsx");
const customer = read("../components/rental/customer-payments.tsx");
const layout = read("../app/app/layout.tsx");
const types = read("../lib/supabase/database.types.ts");
const permissions = read("../lib/core/business-permissions.ts");

test("M4 tables enforce forced RLS, tenant FKs and no direct client writes", () => {
  for (const table of ["rental_charges","rental_payment_transactions","rental_payment_proofs","rental_distribution_rules","rental_payment_distributions"]) {
    assert.ok(migration.includes("create table public."+table+" ("), table+" table missing");
    assert.ok(migration.includes("alter table public."+table+" enable row level security"), table+" RLS missing");
    assert.ok(migration.includes("alter table public."+table+" force row level security"), table+" forced RLS missing");
  }
  assert.ok(migration.includes("from public,anon,authenticated"));
  assert.ok(migration.includes("constraint rental_charges_contract_business_fkey"));
  assert.ok(migration.includes("constraint rental_payment_transactions_charge_business_fkey"));
  assert.ok(migration.includes("constraint rental_payment_proofs_payment_business_fkey"));
  assert.ok(migration.includes("constraint rental_payment_distributions_rule_business_fkey"));
});

test("financial and storage reads are limited to authorized finance roles", () => {
  for (const table of ["rental_charges","rental_payment_transactions","rental_payment_proofs","rental_distribution_rules","rental_payment_distributions"]) {
    const policyNames = {
      rental_charges: "rental_charges_finance_select",
      rental_payment_transactions: "rental_payment_transactions_finance_select",
      rental_payment_proofs: "rental_payment_proofs_finance_select",
      rental_distribution_rules: "rental_distribution_rules_finance_select",
      rental_payment_distributions: "rental_payment_distributions_finance_select",
    };
    const start = migration.indexOf("create policy "+policyNames[table]);
    const end = migration.indexOf(";", start);
    assert.ok(start >= 0, table+" policy missing");
    const policy = migration.slice(start, end+1);
    assert.ok(policy.includes("private.has_business_role"), table+" policy missing role check");
    for (const role of ["owner","admin","manager","finance"]) assert.ok(policy.includes("'"+role+"'"));
  }
  const storageStart = migration.indexOf("create policy m4_payment_proofs_finance_read on storage.objects");
  const storageEnd = migration.indexOf("create or replace function private.create_rental_charge", storageStart);
  const storagePolicy = migration.slice(storageStart, storageEnd);
  assert.ok(storagePolicy.includes("else false"));
  assert.ok(storagePolicy.includes("finance"));
  assert.ok(storagePolicy.trimEnd().endsWith(");"), "storage policy is truncated");
  assert.ok(migration.includes("pg_advisory_xact_lock"), "rule overlap guard must serialize writes");
  assert.ok(permissions.includes("canManagePayments:finance"));
  for (const api of [chargesApi,rulesApi,reviewApi,distributionApi]) assert.ok(api.includes("canManagePayments"));
  assert.ok(dbContract.includes("m4_payment_proofs_finance_read"));
});

test("charge creation and payment review enforce status, amount and audit invariants", () => {
  assert.ok(migration.includes("c.status='issued'"));
  assert.ok(migration.includes("v_paid+v_payment.amount>v_charge.amount"));
  assert.match(migration,/for update/i);
  assert.ok(migration.includes("'payment.confirmed'"));
  assert.ok(migration.includes("'payment.rejected'"));
  assert.ok(migration.includes("A rejection reason is required"));
  assert.ok(migration.includes("status='confirmed' and confirmed_at is not null and confirmed_by is not null"));
});

test("distribution is deterministic, idempotent, serialized and does not move funds", () => {
  assert.ok(migration.includes("unique (payment_transaction_id,beneficiary_type)"));
  assert.ok(migration.includes("v_existing=2"));
  assert.ok(migration.includes("v_existing<>0"));
  assert.ok(migration.includes("order by r.valid_from desc limit 1"));
  assert.ok(migration.includes("funds_moved',false"));
  assert.ok(migration.includes("pg_advisory_xact_lock"));
  assert.ok(migration.includes("array['owner','admin','manager','finance']"));
  assert.ok(distributionApi.includes("calculate_rental_payment_distribution"));
});

test("customer payment links are token-scoped, private and never auto-confirm", () => {
  assert.ok(migration.includes("token_hash=encode(extensions.digest(p_token,'sha256'),'hex')"));
  assert.ok(migration.includes("revoked_at is null and expires_at>now()"));
  assert.ok(migration.includes("grant execute on function public.get_rental_customer_payments(text) to service_role"));
  assert.ok(migration.includes("grant execute on function public.register_rental_customer_payment_proof"));
  assert.ok(customerApi.includes("MAX_BYTES = 8 * 1024 * 1024"));
  assert.ok(customerApi.includes("createPrivateClient"));
  assert.ok(customerApi.includes("register_rental_customer_payment_proof"));
  assert.ok(customer.includes("O envio não confirma o pagamento"));
  assert.ok(!customerApi.includes("status:'confirmed'"));
});

test("finance workspace exposes proof links, manual review and typed database contracts", () => {
  assert.ok(chargesApi.includes("createSignedUrl"));
  assert.ok(manager.includes("Ver comprovativo"));
  assert.ok(manager.includes("Confirmar"));
  assert.ok(manager.includes("Rejeitar"));
  const navigation = read("../lib/core/workspace-navigation.ts");
  const component = read("../components/workspace/workspace-navigation.tsx");
  assert.ok(layout.includes("WorkspaceNavigation"));
  assert.ok(navigation.includes("canManagePayments"));
  assert.ok(component.includes("aria-expanded"));
  for (const name of ["rental_charges","rental_payment_transactions","rental_payment_proofs","rental_distribution_rules","rental_payment_distributions","create_rental_charge","review_rental_payment","create_rental_distribution_rule","calculate_rental_payment_distribution","get_rental_customer_payments","register_rental_customer_payment_proof"]) assert.ok(types.includes(name),name+" missing from database types");
});

test("SQL acceptance contract verifies RLS, grants and private storage", () => {
  assert.ok(dbContract.includes("relforcerowsecurity"));
  assert.ok(dbContract.includes("has_table_privilege"));
  assert.ok(dbContract.includes("has_function_privilege"));
  assert.ok(dbContract.includes("rentflow-payment-proofs"));
  assert.ok(dbContract.includes("public.get_rental_customer_payments(text)"));
  assert.ok(dbContract.includes("public.register_rental_customer_payment_proof"));
  assert.ok(dbContract.includes("public.create_rental_charge"));
  assert.ok(dbContract.includes("public.review_rental_payment"));
  assert.ok(dbContract.includes("public.create_rental_distribution_rule"));
  assert.ok(dbContract.includes("public.calculate_rental_payment_distribution"));
  assert.ok(dbContract.includes("Live Auth/RLS contract"));
  assert.ok(dbContract.includes("set local role authenticated"));
  assert.ok(dbContract.includes("Tenant isolation failed"));
  assert.ok(dbContract.includes("Cross-tenant role membership leak detected"));
});


test("customer proof upload compensates storage when registration fails or throws", () => {
  const uploadApi = read("../app/api/rental/[token]/payments/route.ts");
  assert.ok(uploadApi.includes("cleanupUploadedProof = async () =>"), "uploaded object cleanup callback missing");
  assert.ok(uploadApi.includes("if(error||!data){await cleanupUploadedProof();"), "RPC error must remove uploaded object");
  assert.ok(uploadApi.includes("if(cleanupUploadedProof){try{await cleanupUploadedProof();}"), "thrown RPC/network error must remove uploaded object");
  assert.ok(uploadApi.includes("cleanupUploadedProof=null;"), "successful registration must preserve the proof object");
});


test("distribution rule creation matches the finance permission contract", () => {
  const ruleFunctionStart = migration.indexOf("create or replace function private.create_rental_distribution_rule");
  const ruleFunctionEnd = migration.indexOf("create or replace function public.create_rental_distribution_rule", ruleFunctionStart);
  const ruleFunction = migration.slice(ruleFunctionStart, ruleFunctionEnd);
  assert.ok(ruleFunction.includes("array['owner','admin','manager','finance']"), "manager API permission must be accepted by the database RPC");
  assert.ok(rulesApi.includes("canManagePayments"), "distribution rule API must enforce the shared finance permission");
});


test("finance interfaces use platform design tokens and responsive M4 layouts", () => {
  const finance = read("../components/workspace/payment-manager.tsx");
  const customer = read("../components/rental/customer-payments.tsx");
  const styles = read("../app/globals.css");
  assert.ok(finance.includes("Intl.NumberFormat(\"pt-MZ\""), "finance amounts must use Mozambican locale");
  assert.ok(finance.includes("contractNumbers.get(charge.contract_id)"), "finance list must show human contract number");
  assert.ok(customer.includes("paymentStatus"), "customer portal must show localized payment status labels");
  assert.ok(styles.includes(".payment-workspace") && styles.includes("@media(max-width:760px)"), "M4 surfaces need shared responsive styles");
});


test("business model balance reserves pending proofs and exposes outstanding balance", () => {
  assert.ok(migration.includes("'paid_amount'"), "customer charge summary must expose confirmed amount");
  assert.ok(migration.includes("'pending_amount'"), "customer charge summary must expose pending amount");
  assert.ok(migration.includes("'outstanding_amount'"), "customer charge summary must expose available balance");
  assert.ok(migration.includes("status in ('confirmed','proof_submitted','under_review')"), "pending proofs must reserve charge balance");
  assert.ok(customer.includes("max={charge.outstanding_amount}"), "tenant amount cannot exceed available balance");
  assert.ok(customer.includes("charge.outstanding_amount > 0"), "zero balance must hide proof submission");
  assert.ok(manager.includes("Comissão da plataforma") && manager.includes("Parcela do locador"), "distribution should use business terms");
  assert.ok(manager.includes("não recebe, guarda nem transfere fundos"), "business model must clarify platform does not custody funds");
  assert.ok(manager.includes("Garantias/cauções permanecem indisponíveis"), "guarantees must remain gated pending legal review");
});


test("database acceptance contract asserts pending proofs reserve the charge balance", () => {
  assert.ok(dbContract.includes("proof_submitted") && dbContract.includes("under_review"), "SQL contract must cover pending payment states");
  assert.ok(dbContract.includes("outstanding_amount") || migration.includes("'outstanding_amount'"), "outstanding amount must be visible in customer payment summary");
  assert.ok(migration.includes("Payment exceeds outstanding charge amount, including pending proofs"), "SQL must reject pending over-submission");
});


test("business finance API projects confirmed, pending and outstanding charge totals", () => {
  assert.ok(chargesApi.includes("paid_amount: Number(paidAmount.toFixed(2))"));
  assert.ok(chargesApi.includes("pending_amount: Number(pendingAmount.toFixed(2))"));
  assert.ok(chargesApi.includes("outstanding_amount: Number(Math.max(0"));
  assert.ok(manager.includes("Total cobrado") && manager.includes("Por receber"));
});


test("customer payment portal receives and displays the rejection reason for corrective resubmission", () => {
  assert.ok(migration.includes("'rejection_reason',case when pt.status='rejected' then pt.rejection_reason else null end"));
  assert.ok(customer.includes("rejection_reason: string | null"));
  assert.ok(customer.includes("Motivo indicado pelo locador"));
  assert.ok(customer.includes("submeter novo comprovativo"));
});


test("distribution uses the commercial rule effective when the receipt was confirmed, not when an operator later calculates it", () => {
  const start = migration.indexOf("create or replace function private.calculate_rental_payment_distribution");
  const end = migration.indexOf("create or replace function public.calculate_rental_payment_distribution", start);
  const fn = migration.slice(start, end);
  assert.ok(fn.includes("r.valid_from<=v_payment.confirmed_at"), "rule must be selected by receipt confirmation time");
  assert.ok(fn.includes("r.valid_until>v_payment.confirmed_at"), "rule end boundary must use receipt confirmation time");
  assert.ok(!fn.includes("r.valid_from<=now()"), "delayed calculation must not retroactively change the commission");
});

test("finance charge form preserves entered values after server-side rejection", () => {
  assert.ok(manager.includes("return true;"), "finance action must report success to form handlers");
  assert.ok(manager.includes("if (saved) { setDescription"), "failed charge creation must preserve the form");
});

test("business finance UI reads centrally governed commission rules without editing them", () => {
  assert.ok(manager.includes("rental_platform_distribution_rules") || manager.includes("/api/core/charges"), "finance workspace loads platform distribution rules");
  assert.ok(manager.includes("definidas exclusivamente pela administração global do RentFlow"), "commission owner is clearly identified");
  assert.ok(manager.includes("policy_owner") || manager.includes("rules"), "platform rule data is displayed as read-only context");
  assert.doesNotMatch(manager,/async function createRule/);
  assert.doesNotMatch(manager,/setLessor/);
  assert.match(rulesApi,/status: 403/);
  assert.match(rulesApi,/exclusivamente pela administração global/);
});

test("finance and customer payment interfaces never expose unknown enum codes as raw technical text", () => {
  assert.ok(manager.includes('statusLabels[charge.status] ?? "Estado em actualização"'));
  assert.ok(manager.includes('statusLabels[payment.status] ?? "Estado em actualização"'));
  assert.ok(manager.includes('"Outro meio"'));
  assert.ok(customer.includes('"Outro meio"'));
  assert.ok(customer.includes("Quando o locador emitir uma cobrança"));
});


test("M4 native Business App exposes finance only to finance-capable tenant roles", () => {
  const mobile = read("../apps/mobile/app/business-finance.tsx");
  const entry = read("../apps/mobile/app/index.tsx");
  assert.ok(entry.includes('["owner","admin","manager","finance"].includes(selected.role)'), "mobile finance must be gated by tenant role");
  assert.ok(entry.includes("<BusinessFinance"), "mobile finance workspace must be mounted");
  assert.ok(mobile.includes("/api/core/charges") && mobile.includes("/api/core/payments/"), "mobile finance must use shared Core APIs");
  assert.ok(mobile.includes("Confirmar") && mobile.includes("Rejeitar"), "mobile finance must support manual proof review");
  assert.ok(mobile.includes("Calcular distribuição"), "mobile finance must support distribution calculation");
  assert.ok(mobile.includes("não recebe nem transfere fundos"), "mobile finance must explain direct payment model");
});


test("customer payment access token returns business context without exposing internal tenant or contract UUIDs", () => {
  const start = migration.indexOf("create or replace function private.get_rental_customer_payments");
  const end = migration.indexOf("create or replace function public.get_rental_customer_payments", start);
  const fn = migration.slice(start, end);
  assert.ok(fn.includes("'contract_number'"), "customer portal should receive the human contract reference");
  assert.ok(fn.includes("'business_id'") && fn.includes("'contract_id'"), "trusted server-side upload context must retain tenant and contract identifiers");
  const route = read("../app/api/rental/[token]/payments/route.ts");
  assert.ok(route.includes("const { business_id, contract_id: _contractId"), "tenant identifiers must be retained only in the trusted server scope");
  assert.ok(route.includes("lessor_payment:") && route.includes("NextResponse.json({"), "customer response must return the sanitized payment projection and lessor instructions");
  assert.ok(route.includes("const businessId=(ctx as {business_id?:string}).business_id"), "proof upload must derive storage scope from the trusted server-side context");
});


test("native Business finance maps charge contract UUIDs to human contract numbers", () => {
  const mobile = read("../apps/mobile/app/business-finance.tsx");
  assert.ok(mobile.includes("contracts.find(contract=>contract.id===charge.contract_id)?.contract_number"), "native finance must resolve a human contract number");
  assert.ok(!mobile.includes("charge.contract_id.slice"), "native finance must not truncate and display a contract UUID");
});


test("M4 validation workflow remains scoped to Web acceptance", () => {
  const workflow = read("../.github/workflows/m4-validation.yml");
  assert.ok(!workflow.includes("mobile-business:"), "mobile validation must remain suspended until Web production closure");
  assert.ok(workflow.includes("m4-browser-e2e:"), "Web browser acceptance job must remain enabled");
  assert.ok(workflow.includes("e2e/m4-payments.spec.ts"), "Web payment E2E must remain covered");
  assert.ok(workflow.includes("npm run build"), "Web production build must remain covered");
});


test("native finance distribution-rule dates use clear Mozambique local date input and reject invalid calendar values", () => {
  const mobile = read("../apps/mobile/app/business-finance.tsx");
  assert.ok(mobile.includes("DD/MM/AAAA HH:mm"), "mobile finance must not ask users to type ISO timestamps");
  assert.ok(mobile.includes("formatLocalDateTime(new Date())"), "new rules should default to the current local date and time");
  assert.ok(mobile.includes("parseLocalDateTime(validFrom)"), "start date must be parsed as local business time");
  assert.ok(mobile.includes("valid_from:from.toISOString()"), "API must receive a timezone-aware ISO timestamp");
  assert.ok(mobile.includes("parsed.getDate()===Number(day)"), "invalid calendar dates must not roll over silently");
});


test("native Customer App provides token-scoped M4 payment lookup and proof submission", () => {
  const mobile = read("../apps/mobile/app/customer-payments.tsx");
  const entry = read("../apps/mobile/app/index.tsx");
  const api = read("../app/api/rental/[token]/payments/route.ts");
  assert.ok(entry.includes('<CustomerPayments origin={webUrl} token={customerToken} />'), "customer finance must be mounted only after secure rental-link access");
  assert.ok(mobile.includes('"/payments"') || mobile.includes('"/payments"'), "customer finance must target the token-scoped payments endpoint");
  assert.ok(mobile.includes('form.append("charge_id", charge.id)'), "proof submission must bind to the selected charge");
  assert.ok(mobile.includes('form.append("amount"') && mobile.includes('form.append("reference"'), "proof submission must include amount and transfer reference");
  assert.ok(mobile.includes('form.append("file"'), "proof submission must attach evidence");
  assert.ok(mobile.includes("charge.outstanding_amount > 0") && mobile.includes("amount > charge.outstanding_amount"), "customer must not submit above outstanding balance or at zero balance");
  assert.ok(mobile.includes("rejection_reason") && mobile.includes("Motivo indicado pelo locador"), "rejected proofs must show the reason for corrective resubmission");
  assert.ok(mobile.includes('new Intl.NumberFormat("pt-MZ"'), "customer amounts must use Mozambican locale");
  assert.ok(api.includes("register_rental_customer_payment_proof") && api.includes("status"), "proofs must use the server registration flow and remain pending manual review");
  assert.ok(!mobile.includes("business_id") && !mobile.includes("contract_id"), "native customer UI must not receive internal tenant or contract identifiers");
});


test("native customer proof flow uses JPEG compression and preserves pending manual-review semantics", () => {
  const mobile = read("../apps/mobile/app/customer-payments.tsx");
  const endpoint = read("../app/api/rental/[token]/payments/route.ts");
  assert.ok(mobile.includes("ImageManipulator.SaveFormat.JPEG"), "customer photos must be compressed to JPEG before upload");
  assert.ok(mobile.includes("ImagePicker.requestCameraPermissionsAsync"), "camera upload must request permission");
  assert.ok(mobile.includes("MAX_BYTES") === false, "mobile must not claim server constants are enforced locally");
  assert.ok(mobile.includes("Comprovativo submetido. O pagamento aguarda validação manual do locador."), "success must state that manual review is pending");
  assert.ok(endpoint.includes("status:'confirmed'") === false, "customer upload must never auto-confirm payment");
  assert.ok(endpoint.includes("rentflow-payment-proofs"), "server upload must continue using the private proof bucket");
});


test("M4 separates RentFlow M-Pesa API fee policy from 80/20 distribution", () => {
  const policy = read("../supabase/migrations/20261229143000_m4_payment_channels_api_fee_policy.sql");
  assert.ok(policy.includes("rental_business_payment_settings"));
  assert.ok(policy.includes("rental_business_payment_channels"));
  assert.ok(policy.includes("rental_platform_payment_channels"));
  assert.ok(policy.includes("business_type when 'individual_owner' then 1000 when 'rental_operator' then 1200"));
  assert.ok(policy.includes("Payment fee snapshot is immutable"));
  assert.ok(policy.includes("Payment principal is immutable after creation"));
  assert.ok(policy.includes("new.api_fee_rate_bps:=v_rate"));
  assert.ok(policy.includes("new.api_fee_payer:=v_settings.api_fee_payer"));
  assert.ok(policy.includes("new.tenant_total_amount:=new.amount+new.api_fee_amount"));
  assert.ok(policy.includes("new.lessor_net_amount:=new.amount-new.api_fee_amount"));
  assert.ok(policy.includes("foreign key (payment_channel_id,business_id)"));
  assert.ok(policy.includes("collection_mode='rentflow_mpesa_api'"));
  assert.ok(policy.includes("api_fee_rate_bps=0 and api_fee_amount=0"));
  assert.ok(policy.includes("fee_policy_snapshot"));
  assert.ok(policy.includes("rental_payment_fee_policy_audit"));
  assert.ok(policy.includes("private.has_business_role"));
  assert.ok(policy.includes("public.is_global_admin()"));
  assert.ok(!policy.includes("update public.rental_platform_distribution_rules"));
});

test("M4 payment APIs and interfaces expose separate lessor and platform channels", () => {
  const settingsApi = read("../app/api/core/payment-settings/route.ts");
  const lessorApi = read("../app/api/core/payment-channels/route.ts");
  const lessorPatch = read("../app/api/core/payment-channels/[channelId]/route.ts");
  const platformApi = read("../app/api/core/admin/platform-payment-channels/route.ts");
  const platformPatch = read("../app/api/core/admin/platform-payment-channels/[channelId]/route.ts");
  const platformManager = read("../components/workspace/platform-payment-channel-manager.tsx");
  const adminPage = read("../app/app/admin/page.tsx");
  assert.ok(settingsApi.includes("lessor_channels") && settingsApi.includes("platform_channels"));
  assert.ok(settingsApi.includes("api_fee_payer"));
  assert.ok(lessorApi.includes("owner") && lessorApi.includes("admin"));
  assert.ok(lessorPatch.includes("eq(\"business_id\",c.business.id)"));
  assert.ok(platformApi.includes("is_global_admin"));
  assert.ok(platformPatch.includes("is_global_admin"));
  assert.ok(platformManager.includes("Canais oficiais RentFlow"));
  assert.ok(adminPage.includes("PlatformPaymentChannelManager"));
});

test("tenant portal displays the selected lessor payment route and does not charge API fee for own channels", () => {
  assert.ok(customerApi.includes("rental_business_payment_channels"));
  assert.ok(customerApi.includes("collection_mode"));
  assert.ok(customer.includes("lessorPayment.collection_mode"));
  assert.ok(customer.includes("não têm a taxa da API RentFlow"));
  assert.ok(customer.includes("lessorPayment.channels.map"));
});

test("rounded-zero M-Pesa API fees keep a balanced two-line 80/20 distribution", () => {
  const feeDistribution = read("../supabase/migrations/20261229153000_m4_api_fee_distribution_m5_ledger.sql");
  const calcStart = feeDistribution.indexOf("create or replace function private.calculate_rental_payment_distribution");
  const calcEnd = feeDistribution.indexOf("create or replace function public.calculate_rental_payment_distribution", calcStart);
  const calc = feeDistribution.slice(calcStart, calcEnd);
  assert.ok(calc.includes("v_api_fee<0"), "zero fee after currency rounding must remain valid");
  assert.ok(calc.includes("v_expected_count:=case when v_api_fee>0 then 3 else 2 end"), "zero fee must not require a third distribution row");
  assert.ok(calc.includes("if v_api_fee>0 then"), "platform fee row must only be created for a positive fee");
  const ledgerStart = feeDistribution.indexOf("create or replace function private.post_rental_payment_to_ledger");
  const ledgerEnd = feeDistribution.indexOf("create or replace function public.post_rental_payment_to_ledger", ledgerStart);
  const ledger = feeDistribution.slice(ledgerStart, ledgerEnd);
  assert.ok(ledger.includes("and v_payment.api_fee_amount>0 then 3 else 2 end"), "ledger posting must expect the same number of distribution rows");
});

test("M4/M5 keep 80/20 on principal and account for the API fee separately", () => {
  const feeDistribution = read("../supabase/migrations/20261229153000_m4_api_fee_distribution_m5_ledger.sql");
  const ledger = read("../supabase/migrations/20261225180000_m5_accounting_ledger_settlement.sql");
  assert.ok(feeDistribution.includes("'platform_api_fee'"));
  assert.ok(feeDistribution.includes("v_lessor:=round(v_payment.amount*v_rule.lessor_share_bps/10000.0,2)"));
  assert.ok(feeDistribution.includes("v_platform:=v_payment.amount-v_lessor"));
  assert.ok(feeDistribution.includes("v_lessor:=v_lessor-v_api_fee"));
  assert.ok(feeDistribution.includes("v_expected_total:=case when v_payment.payment_route='rentflow_mpesa_api' and v_payment.api_fee_payer='tenant_added'"));
  assert.ok(feeDistribution.includes("v_beneficiary_type:=case when v_dist.beneficiary_type='platform_api_fee' then 'platform'"));
  assert.ok(feeDistribution.includes("'api_fee_separate_from_80_20',true"));
  assert.ok(feeDistribution.includes("'api_fee_separate_from_distribution',true"));
  assert.ok(ledger.includes("post_rental_payment_to_ledger"));
  assert.ok(!feeDistribution.includes("update public.rental_platform_distribution_rules"));
  assert.ok(!feeDistribution.includes("funds_moved',true"));
});
