import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const contractMigration = read("../supabase/migrations/20261221210000_m3_contracts_core.sql");
const templateMigration = read("../supabase/migrations/20261221213000_m3_contract_templates.sql");
const contractsApi = read("../app/api/core/contracts/route.ts");
const issueApi = read("../app/api/core/contracts/[id]/issue/route.ts");
const templateApi = read("../app/api/core/contract-templates/route.ts");
const templatePublishApi = read("../app/api/core/contract-templates/[id]/publish/route.ts");
const apiContext = read("../lib/auth/api-context.ts");
const profileApi = read("../app/api/core/profile/route.ts");
const mobileCoreApiFiles = [
  "../app/api/core/dashboard/route.ts",
  "../app/api/core/vehicles/route.ts",
  "../app/api/core/reservations/route.ts",
  "../app/api/core/contracts/route.ts",
  "../app/api/core/profile/route.ts",
].map(read);
const manager = read("../components/workspace/contract-manager.tsx");
const templateManager = read("../components/workspace/contract-template-manager.tsx");

test("M3.1 contract schema is tenant-scoped and RLS protected", () => {
  assert.match(contractMigration,/foreign key \(reservation_id,business_id\)[\s\S]*references public\.reservations\(id,business_id\)/i);
  assert.match(contractMigration,/unique \(business_id,contract_number\)/i);
  assert.match(contractMigration,/enable row level security/i);
  assert.match(contractMigration,/force row level security/i);
  assert.match(contractMigration,/private\.is_business_member\(business_id\)/i);
});
test("M3.1 snapshots are sourced from same-tenant reservations, vehicles and customers", () => {
  assert.match(contractMigration,/private\.has_business_role\(p_business_id/);
  assert.match(contractMigration,/where id=p_reservation_id and business_id=p_business_id for update/i);
  assert.match(contractMigration,/from public\.vehicles where id=v_res\.vehicle_id and business_id=p_business_id/i);
  assert.match(contractMigration,/from public\.customers where id=v_res\.customer_id and business_id=p_business_id/i);
  assert.match(contractMigration,/'legal_status','draft_not_yet_accepted'/);
});
test("M3.1 issued versions are immutable to direct authenticated writes", () => {
  assert.match(contractMigration,/insert into public\.rental_contract_versions/i);
  assert.match(contractMigration,/grant select on public\.rental_contracts, public\.rental_contract_versions to authenticated/i);
  assert.match(contractMigration,/revoke all privileges on table public\.rental_contracts, public\.rental_contract_versions from public,anon,authenticated/i);
});
const sharedApiFiles = [
  "../app/api/core/contracts/[id]/protection/route.ts",
  "../app/api/core/contracts/[id]/verification/route.ts",
  "../app/api/core/contracts/[id]/access-link/route.ts",
  "../app/api/core/customers/route.ts",
  "../app/api/core/incidents/route.ts",
  "../app/api/core/vehicles/documents/route.ts",
].map(read);

test("M3.1 API enforces authenticated active-tenant context for Web and Bearer clients", () => {
  for (const source of [contractsApi, issueApi, templateApi, templatePublishApi, profileApi, ...sharedApiFiles]) {
    assert.match(source,/createApiContext\(request\)/);
    assert.doesNotMatch(source,/getActiveBusiness\(\)|createClient\(\)/);
  }
  assert.match(apiContext,/supabase\.auth\.getUser\(bearer\)/);
  assert.match(apiContext,/business_memberships/);
  assert.match(apiContext,/eq\("user_id", user\.id\)/);
  assert.match(apiContext,/eq\("status", "active"\)/);
  assert.match(apiContext,/x-rentflow-business-id/);
  assert.match(apiContext,/Bearer/);
  for (const source of mobileCoreApiFiles) assert.match(source,/createApiContext\(request\)/);
  assert.match(contractsApi,/isUuid\(value\.reservation_id\)/);
  assert.match(issueApi,/isUuid\(id\)/);
  assert.match(issueApi,/eq\("business_id", business\.id\)/);
});
test("M3.1 UI separates draft creation and document issuance from legal acceptance", () => {
  assert.match(manager,/Criar rascunho/);
  assert.match(manager,/Emitir versão/);
  assert.match(manager,/não representa assinatura ou aceitação jurídica/i);
});
test("M3.2 templates are tenant-scoped with immutable published revisions", () => {
  assert.match(templateMigration,/foreign key \(template_id,business_id\)[\s\S]*references public\.rental_contract_templates\(id,business_id\)/i);
  assert.match(templateMigration,/unique \(template_id,version_number\)/i);
  assert.match(templateMigration,/force row level security/i);
  assert.match(templateMigration,/grant select on public\.rental_contract_templates, public\.rental_contract_template_versions to authenticated/i);
  assert.match(templateMigration,/private\.has_business_role\(v_template\.business_id/);
});
test("M7 governance makes business template API read-only and exposes only published global templates", () => {
  assert.ok(templateApi.includes("createApiContext(request)"));
  assert.ok(templateApi.includes('.is("business_id", null)'));
  assert.ok(templateApi.includes('.eq("status", "active")'));
  assert.ok(templateApi.includes("geridos exclusivamente pelo RentFlow"));
  assert.ok(templateApi.includes("status: 403"));
  assert.ok(!templateApi.includes("create_rental_contract_template"));
  assert.ok(templatePublishApi.includes("createApiContext(request)"));
  assert.ok(templatePublishApi.includes('eq("business_id", business.id)'));
  assert.ok(templatePublishApi.includes("publish_rental_contract_template"));
});
test("M7 business template UI is read-only and directs issuance to official versions", () => {
  assert.ok(templateManager.includes("BIBLIOTECA OFICIAL RENTFLOW"));
  assert.ok(templateManager.includes("geridos centralmente pelo RentFlow"));
  assert.ok(!templateManager.includes("async function create("));
  assert.ok(!templateManager.includes("async function publish("));
  assert.ok(manager.includes("Seleccione um modelo oficial"));
  assert.ok(manager.includes("disabled={busy || !templateByContract[item.id]}"));
});

test("M3.2 published template content hash is valid SHA-256 and migration SQL is complete", () => {
  assert.match(templateMigration,/content_hash text not null check \(content_hash ~ '\^\[0-9a-f\]\{64\}\$'\)/);
  assert.match(templateMigration,/encode\(extensions\.digest\(btrim\(p_title\)\|\|E'\\\\n'\|\|p_body,'sha256'\),'hex'\)/);
  assert.doesNotMatch(templateMigration,/\bmd5\s*\(/i);
  assert.equal((templateMigration.match(/create table public\.rental_contract_templates/g) ?? []).length,1);
  assert.equal((templateMigration.match(/create or replace function private\.publish_rental_contract_template/g) ?? []).length,1);
});


test("M1 onboarding and M3 customer-facing interfaces avoid unsafe or technical raw data presentation", () => {
  const onboarding = read("../components/workspace/business-workspace.tsx");
  const customerPortal = read("../components/rental/customer-portal.tsx");
  const contractManager = read("../components/workspace/contract-manager.tsx");
  const styles = read("../app/globals.css");
  assert.ok(onboarding.includes("Array.isArray(businessPayload.businesses)"), "M1 onboarding validates business list shape");
  assert.ok(onboarding.includes("(business.name.trim()[0] || \"N\")"), "M1 business avatar tolerates blank names");
  assert.ok(customerPortal.includes("inspection-checklist"), "M3 customer portal presents human-readable inspection checklist");
  assert.ok(customerPortal.includes("Documento detalhado indisponível"), "M3 customer portal does not expose raw contract snapshot as document fallback");
  assert.ok(!customerPortal.includes("JSON.stringify(i.checklist)"), "M3 customer portal does not print raw checklist JSON");
  assert.ok(contractManager.includes("reservationById.get(item.reservation_id)"), "M3 contract archive uses reservation context when available");
  assert.ok(styles.includes(".inspection-checklist") && styles.includes("@media(max-width:760px)"), "cross-milestone surfaces use responsive shared styles");
});
