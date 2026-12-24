import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=(p)=>readFileSync(new URL(p,import.meta.url),"utf8");
const migration=read("../supabase/migrations/20261221230000_m3_inspections_protection_incidents.sql");
const issue=read("../app/api/core/contracts/[id]/issue/route.ts");
const portal=read("../app/api/rental/[token]/route.ts");
const inspections=read("../app/api/core/contracts/[id]/inspections/route.ts");
const evidence=read("../app/api/core/inspections/[id]/evidence/route.ts");
const finalizeApi=read("../app/api/core/inspections/[id]/finalize/route.ts");
test("M3 inspection model is tenant-scoped and preserves immutable original evidence",()=>{
 for(const t of ["rental_vehicle_inspections","rental_inspection_revisions","rental_inspection_reviews","rental_inspection_evidence","rental_incidents","rental_contract_protection"]){
  assert.match(migration,new RegExp("create table public\\."+t));
  assert.match(migration,new RegExp("alter table public\\."+t+" enable row level security"));
  assert.match(migration,new RegExp("alter table public\\."+t+" force row level security"));
 }
 assert.match(migration,/review_deadline=review_requested_at\+interval '48 hours'/);
 assert.match(migration,/deadline_at=requested_at\+interval '48 hours'/);
 assert.match(migration,/The original inspection row and evidence are deliberately not overwritten/);
 assert.match(migration,/status='review_expired'/);
});
test("M3 customer access uses random bearer token hashes, expiry and revocation",()=>{
 assert.match(migration,/token_hash text not null unique/);
 assert.match(migration,/encode\(extensions\.digest\(p_token,'sha256'\),'hex'\)/);
 assert.match(migration,/revoked_at is null and expires_at>now\(\)/);
 assert.match(portal,/Cache-Control/);
 assert.match(portal,/get_rental_customer_portal/);
});
test("M3 evidence upload validates content signatures and private tenant paths",()=>{
 assert.match(evidence,/bytes\.subarray\(0,5\)\.toString\(\)==="%PDF-"/);
 assert.match(evidence,/createHash\("sha256"\)/);
 assert.match(evidence,/rentflow-vehicle-documents/);
 assert.match(migration,/rentflow_contract_evidence_insert/);
});
test("M3 contracts can be issued against a published version and APIs scope records",()=>{
 assert.match(migration,/issue_rental_contract_from_template/);
 assert.match(migration,/extensions\.digest\(v_content::text,'sha256'\)/);
 assert.match(issue,/issue_rental_contract_from_template/);
 assert.match(inspections,/eq\("business_id",business\.id\)/);
});

test("M3 customer portal exposes append-only revisions and effective expired state",()=>{
 assert.match(migration,/'revisions',coalesce\(\(select jsonb_agg/);
 assert.match(migration,/i\.review_deadline<=now\(\) then 'review_expired'/);
 assert.doesNotMatch(migration,/as \$\s*declare/);
 assert.doesNotMatch(migration,/end \$;/);
});
test("M3 review expiry and access-link revocation are enforced",()=>{
 assert.match(migration,/v_inspection\.status:='review_expired'/);
 assert.match(migration,/return null;/);
 assert.match(migration,/revoke_rental_customer_access_links/);
 assert.match(migration,/revoked_at=now\(\)/);
 assert.match(finalizeApi,/status:410/);
});

const customerPortalComponent=read("../components/rental/customer-portal.tsx");
const customerEvidenceRoute=read("../app/api/rental/[token]/evidence/[evidenceId]/route.ts");
const privateClient=read("../lib/supabase/private.ts");
const evidenceAccessMigration=read("../supabase/migrations/20261222073000_m3_customer_evidence_access.sql");
const portalSql=read("../supabase/migrations/20261222090000_m3_customer_portal_evidence_ids.sql");
test("M3 customer can open only evidence bound to an active contract token",()=>{
 assert.ok(evidenceAccessMigration.includes("and l.revoked_at is null") && evidenceAccessMigration.includes("and l.expires_at>now()"));
 assert.match(evidenceAccessMigration,/e\.id=p_evidence_id/);
 assert.match(customerEvidenceRoute,/get_rental_customer_evidence_path/);
 assert.match(customerEvidenceRoute,/createSignedUrl/);
 assert.match(customerEvidenceRoute,/Cache-Control.*no-store/);
 assert.match(privateClient,/NEXT_PRIVATE_SUPABASE_KEY/);
 assert.match(customerPortalComponent,/api\/rental\/\$\{token\}\/evidence\/\$\{e\.id\}/);
 assert.match(migration,/storage_path text not null/);
});

test("M3 customer portal evidence payload includes stable evidence IDs for secure download links",()=>{
 assert.ok(portalSql.includes("'id',e.id") && portalSql.includes("'caption',e.caption") && portalSql.includes("'media_type',e.media_type") && portalSql.includes("'uploaded_at',e.uploaded_at"), "portal evidence JSON must expose stable ID and metadata only");
});

const expirySchedule=read("../supabase/migrations/20261222100000_m3_schedule_inspection_review_expiry.sql");
test("M3 review expiry is reconciled automatically without accepting disputes",()=>{
 assert.match(expirySchedule,/create extension if not exists pg_cron with schema pg_catalog/);
 assert.match(expirySchedule,/cron\.schedule\(/);
 assert.match(expirySchedule,/'rentflow-expire-inspection-reviews'/);
 assert.match(expirySchedule,/'\*\/5 \* \* \* \*'/);
 assert.match(expirySchedule,/select private\.expire_rental_inspection_reviews\(\)/);
 assert.match(migration,/create or replace function private\.expire_rental_inspection_reviews\(\)/);
 assert.match(migration,/status='expired',resolved_at=now\(\)/);
 assert.match(migration,/status='review_expired'/);
 assert.doesNotMatch(migration,/status='accepted'/);
});

test("M3 customer portal preserves and displays complete inspection review history",()=>{
 assert.ok(portalSql.includes("'review_history',coalesce("));
 assert.ok(portalSql.includes("'reason',rv.reason") && portalSql.includes("'resolution',rv.resolution"));
 assert.ok(portalSql.includes("'deadline_at',rv.deadline_at") && portalSql.includes("'resolved_at',rv.resolved_at"));
 assert.ok(portalSql.includes("where rv.inspection_id=i.id and rv.business_id=i.business_id"));
 assert.match(customerPortalComponent,/Histórico de revisões/);
 assert.match(customerPortalComponent,/Motivo indicado:/);
 assert.match(customerPortalComponent,/Resposta do locador:/);
});

test("M3 customer review API validates identifiers and returns precise safe conflict states",()=>{
 assert.match(portal,/import \{ isUuid \} from "@\/lib\/core\/request-validation"/);
 assert.match(portal,/!isUuid\(value\.inspection_id\)/);
 assert.match(portal,/error\.code === "23505"/);
 assert.match(portal,/status: 409/);
 assert.match(portal,/error\.code === "42501" \|\| error\.code === "P0002"/);
 assert.match(portal,/status: 404/);
 assert.match(portal,/error\.code === "22023"/);
 assert.match(portal,/status: 422/);
 assert.match(portal,/status: 500/);
 assert.match(portal,/no-store, private/);
});

const customerUploadMigration=read("../supabase/migrations/20261224100000_m3_customer_evidence_upload.sql");
const customerUploadRoute=read("../app/api/rental/[token]/evidence/route.ts");
test("M3 customer evidence upload is token-scoped, private, append-only and audited",()=>{
 assert.match(customerUploadMigration,/uploaded_by drop not null/);
 assert.match(customerUploadMigration,/customer_access_link_id/);
 assert.match(customerUploadMigration,/private\.get_rental_customer_evidence_upload_context/);
 assert.match(customerUploadMigration,/private\.register_rental_customer_inspection_evidence/);
 assert.match(customerUploadMigration,/storage\.objects/);
 assert.match(customerUploadMigration,/customer_access_link_id uuid references public\.rental_customer_access_links\(id\)/);
 assert.match(customerUploadMigration,/null,v_link\.id/);
 assert.match(customerUploadMigration,/inspection\.evidence\.customer_uploaded/);
 assert.match(customerUploadRoute,/createPrivateClient/);
 assert.match(customerUploadRoute,/createHash\("sha256"\)/);
 assert.match(customerUploadRoute,/remove\(\[storagePath\]\)/);
});

test("M3 Customer Web lets the tenant append evidence through the token-scoped upload API",()=>{
 assert.match(customerPortalComponent,/async function uploadEvidence\(id:string\)/);
 assert.match(customerPortalComponent,/fetch\("\/api\/rental\/"\+token\+"\/evidence"/);
 assert.match(customerPortalComponent,/form\.set\("inspection_id",id\)/);
 assert.match(customerPortalComponent,/form\.set\("file",file\)/);
 assert.match(customerPortalComponent,/accept="image\/jpeg,image\/png"/);
 assert.match(customerPortalComponent,/file\.size>4\*1024\*1024/);
 assert.match(customerUploadRoute,/!\/\^\[A-Za-z0-9_-\]\{40,64\}\$\/\.test\(token\)/);
 assert.match(customerUploadRoute,/function validImageSignature\(bytes: Uint8Array, mediaType: string\)/);
 assert.match(customerUploadRoute,/register_rental_customer_inspection_evidence/);
 assert.match(customerPortalComponent,/Fotografia adicionada ao histórico/);
});
