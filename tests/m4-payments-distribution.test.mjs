import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const migration = read("../supabase/migrations/20261225100000_m4_payments_distribution.sql");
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

test("M4 tables enforce tenant RLS and prevent direct client writes", () => {
  for (const table of ["rental_charges","rental_payment_transactions","rental_payment_proofs","rental_distribution_rules","rental_payment_distributions"]) {
    assert.ok(migration.toLowerCase().includes("create table public."+table+" ("), table+" table missing");
    assert.ok(migration.toLowerCase().includes("alter table public."+table+" enable row level security"), table+" RLS not enabled");
    assert.ok(migration.toLowerCase().includes("alter table public."+table+" force row level security"), table+" RLS not forced");
  }
  assert.ok(migration.includes("revoke all privileges on table public.rental_charges"));
  assert.ok(migration.includes("from public,anon,authenticated"));
  const storagePolicyStart = migration.indexOf("create policy m4_payment_proofs_finance_read on storage.objects");
  const storagePolicyEnd = migration.indexOf("create or replace function private.create_rental_charge", storagePolicyStart);
  const storagePolicy = migration.slice(storagePolicyStart, storagePolicyEnd);
  assert.ok(storagePolicy.includes("else false"));
  assert.match(storagePolicy, /has_business_role[\\s\\S]*array\\['owner','admin','manager','finance'\\]/);
  assert.match(storagePolicy, /\\[1-5\\]\\[0-9a-f\\]\\{3\\}.*\\
});

test("M4 financial access is restricted to finance-capable roles", () => {
  for (const table of ["rental_charges","rental_payment_transactions","rental_distribution_rules","rental_payment_distributions"]) {
    const start = migration.indexOf("create policy ", migration.indexOf("create table public."+table));
    const policy = migration.slice(start, migration.indexOf(";", start)+1);
    assert.ok(policy.includes("private.has_business_role"));
    for (const role of ["owner","admin","manager","finance"]) assert.ok(policy.includes("'"+role+"'"));
    assert.ok(!policy.includes("private.is_business_member"));
  }
  assert.ok(permissions.includes("canManagePayments:finance"));
  for (const api of [chargesApi,rulesApi,reviewApi,distributionApi]) assert.ok(api.includes("canManagePayments"));
});

test("charges require issued contracts and payment review is auditable and bounded", () => {
  assert.ok(migration.includes("c.status='issued'"));
  assert.ok(migration.includes("v_paid+v_payment.amount>v_charge.amount"));
  assert.match(migration,/for update/i);
  assert.ok(migration.includes("'payment.confirmed'"));
  assert.ok(migration.includes("'payment.rejected'"));
  assert.ok(migration.includes("A rejection reason is required"));
});

test("distribution is idempotent, serialized and explicitly does not move funds", () => {
  assert.ok(migration.includes("unique (payment_transaction_id,beneficiary_type)"));
  assert.ok(migration.includes("v_existing=2"));
  assert.ok(migration.includes("v_existing<>0"));
  assert.ok(migration.includes("order by r.valid_from desc limit 1"));
  assert.ok(migration.includes("funds_moved',false"));
  assert.ok(distributionApi.includes("calculate_rental_payment_distribution"));
});

test("customer proof flow is token-scoped, private and does not auto-confirm", () => {
  assert.ok(migration.includes("token_hash=encode(extensions.digest(p_token,'sha256'),'hex')"));
  assert.ok(migration.includes("revoked_at is null and expires_at>now()"));
  assert.ok(migration.includes("grant execute on function public.get_rental_customer_payments(text) to service_role"));
  assert.ok(migration.includes("to service_role"));
  assert.ok(customerApi.includes("MAX_BYTES = 8 * 1024 * 1024"));
  assert.ok(customerApi.includes("createPrivateClient"));
  assert.ok(customer.includes("O envio não confirma o pagamento"));
});

test("finance workspace exposes signed proof links, review and typed M4 RPCs", () => {
  assert.ok(chargesApi.includes("createSignedUrl"));
  assert.ok(manager.includes("Ver comprovativo"));
  assert.ok(manager.includes("Confirmar"));
  assert.ok(manager.includes("Rejeitar"));
  assert.ok(layout.includes("canManagePayments"));
  for (const name of ["rental_charges","rental_payment_transactions","rental_payment_proofs","rental_distribution_rules","rental_payment_distributions","create_rental_charge","review_rental_payment","create_rental_distribution_rule","calculate_rental_payment_distribution","get_rental_customer_payments","register_rental_customer_payment_proof"]) assert.ok(types.includes(name),name+" missing from database types");
});
/);
  assert.ok(storagePolicy.trimEnd().endsWith(");"), "storage policy must be complete before first RPC");
  assert.ok(migration.includes("pg_advisory_xact_lock"), "rule overlap check must serialize concurrent writes");
  assert.ok(migration.includes("create policy m4_payment_proofs_finance_read on storage.objects"));
});

test("M4 financial access is restricted to finance-capable roles", () => {
  for (const table of ["rental_charges","rental_payment_transactions","rental_distribution_rules","rental_payment_distributions"]) {
    const start = migration.indexOf("create policy ", migration.indexOf("create table public."+table));
    const policy = migration.slice(start, migration.indexOf(";", start)+1);
    assert.ok(policy.includes("private.has_business_role"));
    for (const role of ["owner","admin","manager","finance"]) assert.ok(policy.includes("'"+role+"'"));
    assert.ok(!policy.includes("private.is_business_member"));
  }
  assert.ok(permissions.includes("canManagePayments:finance"));
  for (const api of [chargesApi,rulesApi,reviewApi,distributionApi]) assert.ok(api.includes("canManagePayments"));
});

test("charges require issued contracts and payment review is auditable and bounded", () => {
  assert.ok(migration.includes("c.status='issued'"));
  assert.ok(migration.includes("v_paid+v_payment.amount>v_charge.amount"));
  assert.match(migration,/for update/i);
  assert.ok(migration.includes("'payment.confirmed'"));
  assert.ok(migration.includes("'payment.rejected'"));
  assert.ok(migration.includes("A rejection reason is required"));
});

test("distribution is idempotent, serialized and explicitly does not move funds", () => {
  assert.ok(migration.includes("unique (payment_transaction_id,beneficiary_type)"));
  assert.ok(migration.includes("v_existing=2"));
  assert.ok(migration.includes("v_existing<>0"));
  assert.ok(migration.includes("order by r.valid_from desc limit 1"));
  assert.ok(migration.includes("funds_moved',false"));
  assert.ok(distributionApi.includes("calculate_rental_payment_distribution"));
});

test("customer proof flow is token-scoped, private and does not auto-confirm", () => {
  assert.ok(migration.includes("token_hash=encode(extensions.digest(p_token,'sha256'),'hex')"));
  assert.ok(migration.includes("revoked_at is null and expires_at>now()"));
  assert.ok(migration.includes("grant execute on function public.get_rental_customer_payments(text) to service_role"));
  assert.ok(migration.includes("to service_role"));
  assert.ok(customerApi.includes("MAX_BYTES = 8 * 1024 * 1024"));
  assert.ok(customerApi.includes("createPrivateClient"));
  assert.ok(customer.includes("O envio não confirma o pagamento"));
});

test("finance workspace exposes signed proof links, review and typed M4 RPCs", () => {
  assert.ok(chargesApi.includes("createSignedUrl"));
  assert.ok(manager.includes("Ver comprovativo"));
  assert.ok(manager.includes("Confirmar"));
  assert.ok(manager.includes("Rejeitar"));
  assert.ok(layout.includes("canManagePayments"));
  for (const name of ["rental_charges","rental_payment_transactions","rental_payment_proofs","rental_distribution_rules","rental_payment_distributions","create_rental_charge","review_rental_payment","create_rental_distribution_rule","calculate_rental_payment_distribution","get_rental_customer_payments","register_rental_customer_payment_proof"]) assert.ok(types.includes(name),name+" missing from database types");
});
