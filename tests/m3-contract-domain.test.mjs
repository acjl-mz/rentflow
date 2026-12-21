import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const migration = read("../supabase/migrations/20261221210000_m3_contracts_core.sql");
const contractsApi = read("../app/api/core/contracts/route.ts");
const issueApi = read("../app/api/core/contracts/[id]/issue/route.ts");
const manager = read("../components/workspace/contract-manager.tsx");

test("M3 contract schema is tenant-scoped, reservation-bound and RLS protected", () => {
  assert.match(migration, /foreign key \(reservation_id,business_id\)[\s\S]*references public\.reservations\(id,business_id\)/i);
  assert.match(migration, /unique \(reservation_id\)/i);
  assert.match(migration, /alter table public\.rental_contracts enable row level security/i);
  assert.match(migration, /alter table public\.rental_contracts force row level security/i);
  assert.match(migration, /alter table public\.rental_contract_versions enable row level security/i);
  assert.match(migration, /alter table public\.rental_contract_versions force row level security/i);
  assert.match(migration, /private\.is_business_member\(business_id\)/i);
});

test("M3 contract snapshots are created from same-tenant reservation data", () => {
  assert.match(migration, /private\.has_business_role\(p_business_id/);
  assert.match(migration, /where id=p_reservation_id and business_id=p_business_id for update/i);
  assert.match(migration, /from public\.vehicles where id=v_res\.vehicle_id and business_id=p_business_id/i);
  assert.match(migration, /from public\.customers where id=v_res\.customer_id and business_id=p_business_id/i);
  assert.match(migration, /'legal_status','draft_not_yet_accepted'/);
  assert.match(migration, /unique \(business_id,contract_number\)/i);
});

test("M3 issued contract versions are append-only and generated atomically", () => {
  assert.match(migration, /insert into public\.rental_contract_versions/i);
  assert.match(migration, /v_next := coalesce\(v_contract\.current_version,0\)\+1/i);
  assert.match(migration, /update public\.rental_contracts set status='issued'/i);
  assert.match(migration, /grant select on public\.rental_contracts, public\.rental_contract_versions to authenticated/i);
  assert.match(migration, /revoke all privileges on table public\.rental_contracts, public\.rental_contract_versions from public,anon,authenticated/i);
  assert.match(migration, /only draft contracts can be issued/i);
});

test("M3 API requires authenticated tenant context and validates reservation/contract identifiers", () => {
  assert.match(contractsApi, /supabase\.auth\.getUser\(\)/);
  assert.match(contractsApi, /getActiveBusiness\(\)/);
  assert.match(contractsApi, /isUuid\(value\.reservation_id\)/);
  assert.match(contractsApi, /p_business_id: business\.id/);
  assert.match(issueApi, /isUuid\(id\)/);
  assert.match(issueApi, /eq\("business_id", business\.id\)/);
  assert.match(issueApi, /issue_rental_contract/);
});

test("M3 interface distinguishes draft creation from legal signature acceptance", () => {
  assert.match(manager, /Criar rascunho/);
  assert.match(manager, /Emitir versão/);
  assert.match(manager, /não representa assinatura ou aceitação jurídica/i);
});
