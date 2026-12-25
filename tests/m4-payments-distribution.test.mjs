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

test("M4 creates tenant-scoped financial tables with forced RLS and no direct client writes", () => {
  for (const table of ["rental_charges","rental_payment_transactions","rental_payment_proofs","rental_distribution_rules","rental_payment_distributions"]) {
    assert.match(migration, new RegExp("alter table public\\."+table+" enable row level security", "i"));
    assert.match(migration, new RegExp("alter table public\\."+table+" force row level security", "i"));
  }
  assert.match(migration,/revoke all privileges on table public\\.rental_charges[\\s\\S]*from public,anon,authenticated/i);
  assert.match(migration,/grant select on public\\.rental_payment_proofs to authenticated/i);
  assert.match(migration,/private\\.has_business_role\\(business_id,array\\['owner','admin','manager','finance'\\]\\)/);
  assert.match(migration,/create policy m4_payment_proofs_finance_read on storage\\.objects/i);
});

test("M4 charge creation and payment review enforce financial roles and issued contracts", () => {
  assert.match(migration,/private\\.has_business_role\\(p_business_id,array\\['owner','admin','manager','finance'\\]\\)/);
  assert.match(migration,/c\\.status='issued'/);
  assert.match(chargesApi,/canManagePayments/);
  assert.match(reviewApi,/canManagePayments/);
  assert.match(reviewApi,/review_rental_payment/);
  assert.match(migration,/v_paid\\+v_payment\\.amount>v_charge\\.amount/);
  assert.match(migration,/for update/);
});

test("M4 distribution is deterministic, idempotent and records no movement of funds", () => {
  assert.match(migration,/constraint rental_distribution_rules_total_check check \\(lessor_share_bps \\+ platform_share_bps = 10000\\)/);
  assert.match(migration,/v_existing=2/);
  assert.match(migration,/for update/);
  assert.match(migration,/order by r\\.valid_from desc limit 1/);
  assert.match(migration,/funds_moved',false/);
  assert.match(distributionApi,/canManagePayments/);
  assert.match(rulesApi,/canManagePayments/);
});

test("M4 customer proof flow is token-scoped, private and does not auto-confirm payments", () => {
  assert.match(migration,/expires_at>now\(\)/);
  assert.match(migration,/c\\.id=v_link\\.contract_id and c\\.business_id=v_link\\.business_id/);
  assert.match(migration,/status,'proof_submitted'/);
  assert.match(migration,/grant execute on function public\\.get_rental_customer_payments\\(text\\) to service_role/i);
  assert.match(migration,/grant execute on function public\\.register_rental_customer_payment_proof[\\s\\S]*to service_role/i);
  assert.match(customerApi,/MAX_BYTES = 8 \* 1024 \* 1024/);
  assert.match(customerApi,/rentflow-payment-proofs/);
  assert.match(customer,/O envio não confirma o pagamento/);
});

test("M4 finance workspace exposes proof links and payment navigation only to finance-capable roles", () => {
  assert.match(chargesApi,/createSignedUrl/);
  assert.match(manager,/Ver comprovativo/);
  assert.match(manager,/review/);
  assert.match(layout,/canManagePayments/);
  for (const name of ["rental_charges","rental_payment_transactions","rental_payment_proofs","rental_distribution_rules","rental_payment_distributions","create_rental_charge","review_rental_payment","create_rental_distribution_rule","calculate_rental_payment_distribution","get_rental_customer_payments","register_rental_customer_payment_proof"]) assert.ok(types.includes(name), name+" missing from generated database types");
});
