import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path) => readFileSync(join(import.meta.dirname, path), "utf8");
const migration = read("../supabase/migrations/20261226190000_m7_platform_governance_rules.sql");
const distributionApi = read("../app/api/core/distribution-rules/route.ts");
const chargeApi = read("../app/api/core/charges/route.ts");
const templatesApi = read("../app/api/core/contract-templates/route.ts");
const issueApi = read("../app/api/core/contracts/[id]/issue/route.ts");
const templateManager = read("../components/workspace/contract-template-manager.tsx");
const contractManager = read("../components/workspace/contract-manager.tsx");
const financeManager = read("../components/workspace/payment-manager.tsx");
const tenantAccessApi = read("../app/api/core/contracts/[id]/access-link/route.ts");

test("tenant cannot create or change platform commission", () => {
  assert.match(distributionApi, /status: 403/);
  assert.match(distributionApi, /exclusivamente pela administração global/);
  assert.match(chargeApi, /rental_platform_distribution_rules/);
  assert.doesNotMatch(chargeApi, /from\("rental_distribution_rules"\)/);
  assert.match(migration, /private\.is_global_admin\(\)/);
  assert.match(migration, /revoke all on function public\.create_rental_distribution_rule/);
});

test("only global administrators may create global commission policy", () => {
  assert.match(migration, /create_platform_distribution_rule/);
  assert.match(migration, /Global administrator permission required/);
  assert.match(migration, /platform_configuration_audit/);
  assert.match(migration, /tstzrange\(r\.valid_from/);
});

test("tenant contract-template interface is read-only and lists global active templates", () => {
  assert.match(templatesApi, /\.is\("business_id", null\)/);
  assert.match(templatesApi, /\.eq\("status", "active"\)/);
  assert.match(templatesApi, /status: 403/);
  assert.doesNotMatch(templateManager, /async function create\(/);
  assert.doesNotMatch(templateManager, /async function publish\(/);
  assert.match(templateManager, /geridos centralmente pelo RentFlow/);
});

test("contract issuance requires an official system template", () => {
  assert.match(issueApi, /Seleccione uma versão oficial de contrato disponibilizada pelo RentFlow/);
  assert.match(issueApi, /issue_rental_contract_from_template/);
  assert.doesNotMatch(issueApi, /await supabase\.rpc\("issue_rental_contract"/);
  assert.match(contractManager, /disabled=\{busy \|\| !templateByContract\[item\.id\]\}/);
  assert.match(migration, /where id=p_template_version_id and business_id is null/);
});

test("legacy tenant RPCs cannot bypass platform governance", () => {
  assert.match(migration, /revoke all on function private\.create_rental_distribution_rule/);
  assert.match(migration, /revoke all on function public\.create_rental_distribution_rule/);
  assert.match(migration, /revoke all on function private\.issue_rental_contract\(uuid\)/);
  assert.match(migration, /revoke all on function public\.issue_rental_contract\(uuid\)/);
  assert.match(migration, /where id=p_template_version_id and business_id is null/);
  assert.match(migration, /rental_platform_distribution_rules r/);
  assert.match(migration, /platform_rule_id/);
  assert.match(migration, /as \$\$ select private\.issue_rental_contract_from_template\(\$1,\$2\); \$\$;/);
});

test("public privileged RPC wrappers do not run as SECURITY DEFINER", () => {
  assert.match(migration, /create or replace function public\.create_business_expense/);
  assert.match(migration, /create or replace function public\.issue_rental_contract_certificate/);
  assert.match(migration, /create or replace function public\.revoke_rental_contract_certificate/);
  const wrappers = migration.slice(migration.indexOf("Security-advisor remediation:"));
  for (const fn of ["create_business_expense", "issue_rental_contract_certificate", "revoke_rental_contract_certificate"]) {
    const start = wrappers.indexOf("create or replace function public." + fn);
    assert.notEqual(start, -1, `missing public wrapper for ${fn}`);
    const end = wrappers.indexOf("$;", start);
    const definition = wrappers.slice(start, end < 0 ? undefined : end + 3);
    assert.match(definition, /security invoker/i, `${fn} must run as invoker`);
    assert.doesNotMatch(definition, /security definer/i, `${fn} must not run as definer`);
  }
  assert.match(wrappers, /revoke all on function private\.create_business_expense/);
});

test("issued contracts expose revocable secure tenant web access", () => {
  assert.match(contractManager, /createTenantLink/);
  assert.match(contractManager, /revokeTenantLinks/);
  assert.match(contractManager, /\/access-link/);
  assert.match(contractManager, /navigator\.clipboard\.writeText/);
  assert.match(tenantAccessApi, /create_rental_customer_access_link/);
  assert.match(tenantAccessApi, /revoke_rental_customer_access_links/);
  assert.match(tenantAccessApi, /createHash\("sha256"\)/);
  assert.match(tenantAccessApi, /randomBytes\(32\)/);
  assert.ok(tenantAccessApi.includes("7 * 24 * 60 * 60 * 1000"), "tenant access links must expire after seven days");
  assert.match(tenantAccessApi, /canManageReservations/);
});

test("tenant web portal includes contract, inspection review and payment workflows", () => {
  const portal = read("../components/rental/customer-portal.tsx");
  const payments = read("../components/rental/customer-payments.tsx");
  const paymentApi = read("../app/api/rental/[token]/payments/route.ts");
  assert.match(portal, /CustomerPaymentsPortal token=\{token\}/);
  assert.match(portal, /Pedir revisão/);
  assert.match(portal, /Histórico de revisões/);
  assert.match(payments, /Submeter comprovativo/);
  assert.match(payments, /O pagamento é feito directamente ao locador/);
  assert.match(paymentApi, /register_rental_customer_payment_proof/);
  assert.match(paymentApi, /business_id: _businessId/);
  assert.match(paymentApi, /contract_id: _contractId/);
});

test("business finance screen explains commission policy is platform-controlled", () => {
  assert.match(financeManager, /definidas exclusivamente pela administração global do RentFlow/);
  assert.doesNotMatch(financeManager, /async function createRule/);
  assert.doesNotMatch(financeManager, /lessor_share_bps: Math\.round/);
});


test("tenant portal routes enforce bearer-link privacy, scope and evidence validation", () => {
  const portalPage = read("../app/rental/[token]/page.tsx");
  const portalApi = read("../app/api/rental/[token]/route.ts");
  const evidenceApi = read("../app/api/rental/[token]/evidence/route.ts");
  const paymentApi = read("../app/api/rental/[token]/payments/route.ts");
  assert.match(portalPage, /force-dynamic/);
  assert.match(portalPage, /\^\[A-Za-z0-9_-/);
  assert.match(portalApi, /Cache-Control.*no-store/);
  assert.match(portalApi, /get_rental_customer_portal/);
  assert.match(portalApi, /request_rental_inspection_review/);
  assert.match(portalApi, /Object\.keys\(value\)\.length !== 2/);
  assert.match(portalApi, /48 horas/);
  assert.match(evidenceApi, /MAX_FILE_SIZE = 4 \* 1024 \* 1024/);
  assert.match(evidenceApi, /validImageSignature/);
  assert.match(evidenceApi, /get_rental_customer_evidence_upload_context/);
  assert.match(evidenceApi, /register_rental_customer_inspection_evidence/);
  assert.match(evidenceApi, /\.remove\(\[storagePath\]\)/);
  assert.match(paymentApi, /Cache-Control.*no-store/);
  assert.match(paymentApi, /MAX_BYTES = 8 \* 1024 \* 1024/);
  assert.match(paymentApi, /register_rental_customer_payment_proof/);
  assert.match(paymentApi, /business_id: _businessId/);
  assert.match(paymentApi, /contract_id: _contractId/);
});
