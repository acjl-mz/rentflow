import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
const migration=read("../supabase/migrations/20261225180000_m5_accounting_ledger_settlement.sql");
const contract=read("../supabase/tests/rentflow_m5_accounting_contract.sql");

test("M5 creates tenant-scoped accounting and settlement tables with forced RLS",()=>{
 const policies={
  rental_financial_beneficiaries:"rental_financial_beneficiaries_finance_select",
  rental_settlements:"rental_settlements_finance_select",
  rental_settlement_attempts:"rental_settlement_attempts_finance_select",
  rental_settlement_reconciliations:"rental_settlement_reconciliations_finance_select",
  rental_settlement_reversals:"rental_settlement_reversals_finance_select",
  rental_accounting_ledger_entries:"rental_accounting_ledger_finance_select",
 };
 for(const [table,policy] of Object.entries(policies)){
  assert.ok(migration.includes("create table public."+table+" ("),table);
  assert.ok(migration.includes("alter table public."+table+" enable row level security"),table);
  assert.ok(migration.includes("alter table public."+table+" force row level security"),table);
  assert.ok(migration.includes("create policy "+policy),policy);
 }
});

test("ledger is append-only, balanced and idempotent",()=>{
 assert.ok(migration.includes("prevent_rental_ledger_mutation"));
 assert.match(migration,/before update or delete on public\.rental_accounting_ledger_entries/);
 assert.ok(migration.includes("unique (business_id,idempotency_key)"));
 assert.ok(migration.includes("unique (source_type,source_id,line_number)"));
 assert.ok(migration.includes("direct_receipt_control"));
 assert.ok(migration.includes("beneficiary_payable"));
 assert.ok(migration.includes("Only confirmed direct receipts can be posted"));
 assert.ok(migration.includes("on conflict (business_id,idempotency_key) do nothing"));
});

test("settlement execution is sandbox-only and requires beneficiary verification",()=>{
 assert.ok(migration.includes("execution_mode text not null default 'sandbox' check (execution_mode='sandbox')"));
 assert.ok(migration.includes("provider_code text not null default 'sandbox_simulator' check (provider_code='sandbox_simulator')"));
 assert.ok(migration.includes("Beneficiary must be verified before sandbox settlement simulation"));
 assert.ok(migration.includes("'funds_moved',false"));
 assert.ok(!migration.includes("mpesa_b2c"));
 assert.ok(!migration.includes("http"));
});

test("reconciliation and reversal preserve immutable history",()=>{
 assert.ok(migration.includes("expected_amount"));
 assert.ok(migration.includes("observed_amount"));
 assert.ok(migration.includes("status text not null check (status in ('matched','mismatch'))"));
 assert.ok(migration.includes("reversal_of_entry_id"));
 assert.ok(migration.includes("Reversal exceeds unreversed settlement amount"));
 assert.ok(migration.includes("settlement_reversal"));
});

test("beneficiary verification and role boundaries are server enforced",()=>{
 assert.ok(migration.includes("private.has_business_role(v_beneficiary.business_id,array['owner','admin'])"));
 assert.ok(migration.includes("verification_status=p_status"));
 assert.ok(migration.includes("array['owner','admin','finance']"));
 assert.ok(contract.includes("relforcerowsecurity"));
 assert.ok(contract.includes("has_function_privilege"));
 assert.ok(contract.includes("Append-only ledger trigger missing"));
});


test("M5 accounting workspace exposes responsive ledger and role-scoped actions",()=>{
 const ui=read("../components/workspace/accounting-manager.tsx");
 const navigation=read("../lib/core/workspace-navigation.ts");
 const page=read("../app/app/accounting/page.tsx");
 assert.ok(ui.includes('role="tablist"'));
 assert.ok(ui.includes('id:"overview"'));
 assert.ok(ui.includes('id:"settlements"'));
 assert.ok(ui.includes('id:"ledger"'));
 assert.ok(ui.includes("canVerifyBeneficiaries&&"));
 assert.ok(ui.includes("canManageSettlement&&"));
 assert.ok(ui.includes("started_at"),"settlement attempt timestamps must match SQL schema");
 assert.ok(ui.includes("accounting-table-wrap"));
 assert.ok(navigation.includes('{ href: "/app/accounting", label: "Contabilidade" }'));
 assert.ok(navigation.includes("permissions?.canManagePayments"));
 assert.ok(page.includes('["owner","admin"].includes(business.role)'));
 assert.ok(page.includes('["owner","admin","finance"].includes(business.role)'));
});

test("M5 posts the RentFlow API fee as a distinct payable line without changing 80/20",()=>{
 const feeMigration=read("../supabase/migrations/20261229153000_m4_api_fee_distribution_m5_ledger.sql");
 assert.ok(feeMigration.includes("'platform_api_fee'"));
 assert.ok(feeMigration.includes("v_expected_count:=case when v_payment.payment_route='rentflow_mpesa_api' and v_payment.api_fee_amount>0 then 3 else 2 end"));
 assert.ok(feeMigration.includes("v_expected_total:=case when v_payment.payment_route='rentflow_mpesa_api' and v_payment.api_fee_payer='tenant_added'"));
 assert.ok(feeMigration.includes("beneficiary_account_type',v_beneficiary_type"));
 assert.ok(feeMigration.includes("'api_fee_separate_from_80_20',true"));
});
