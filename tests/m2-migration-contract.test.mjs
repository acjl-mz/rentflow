import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const schema = read("../supabase/migrations/20261221170001_m2_vehicle_documents_and_reservation_extensions.sql");
const reservationEdit = read("../supabase/migrations/20261221170014_m2_pending_reservation_edit.sql");
const indexes = read("../supabase/migrations/20261221170135_m2_foreign_key_support_indexes.sql");
const audit = read("../supabase/migrations/20261221170328_m2_complete_reservation_audit.sql");

test("M2 document and extension schema enforces tenant isolation and private storage", () => {
  assert.match(schema, /alter table public\.vehicle_documents enable row level security/i);
  assert.match(schema, /alter table public\.vehicle_documents force row level security/i);
  assert.match(schema, /alter table public\.reservation_extensions enable row level security/i);
  assert.match(schema, /alter table public\.reservation_extensions force row level security/i);
  assert.match(schema, /reservation_extensions_one_pending_per_reservation_uidx/);
  assert.match(schema, /values \('rentflow-vehicle-documents','rentflow-vehicle-documents',false,10485760/);
  assert.match(schema, /private\.has_business_role\(v\.business_id,array\['owner','admin','manager','operations'\]\)/);
  assert.match(schema, /private\.is_business_member\(v\.business_id\)/);
});

test("M2 reservation edit is atomic, permission checked and conflict aware", () => {
  assert.match(reservationEdit, /for update/i);
  assert.match(reservationEdit, /private\.has_business_role\(p_business_id/);
  assert.match(reservationEdit, /pg_advisory_xact_lock/);
  assert.match(reservationEdit, /r\.start_at<p_end_at and r\.end_at>p_start_at/);
  assert.match(reservationEdit, /v_total:=round\(v_rate\*v_days,2\)/);
  assert.match(reservationEdit, /create trigger reservations_audit/i);
});

test("M2 audit captures complete before and after reservation snapshots", () => {
  for (const field of ["vehicle_id","customer_id","start_at","end_at","status","daily_rate_snapshot","billable_days","total_amount","currency_code","notes"]) {
    assert.match(audit, new RegExp("'"+field+"'", "g"));
  }
  assert.match(audit, /reservation\.status_changed/);
  assert.match(audit, /reservation\.updated/);
});

test("M2 foreign-key support indexes cover document and extension references", () => {
  for (const index of [
    "reservations_created_by_idx","reservations_customer_business_fk_idx",
    "reservations_vehicle_business_fk_idx","vehicle_documents_uploaded_by_idx",
    "vehicle_documents_vehicle_business_fk_idx","reservation_extensions_requested_by_idx",
    "reservation_extensions_decided_by_idx","reservation_extensions_reservation_business_fk_idx"
  ]) assert.match(indexes, new RegExp("create index if not exists "+index, "i"));
});

test("M2 extension schema and decision RPC enforce single pending request and atomic decision", () => {
  assert.match(schema, /reservation_extensions_one_pending_per_reservation_uidx/);
  assert.match(schema, /where status='pending'/i);
  assert.match(schema, /for update/i);
  assert.match(schema, /private\.has_business_role\(v_extension\.business_id,array\['owner','admin','manager'\]\)/);
  assert.match(schema, /pg_advisory_xact_lock/);
  assert.match(schema, /v_extension\.requested_end_at <= v_reservation\.end_at/);
  assert.match(schema, /additional_days=v_days-v_reservation\.billable_days/);
  assert.match(schema, /additional_amount=greatest\(0,v_amount-v_reservation\.total_amount\)/);
});

test("M2 operational grants revoke anon access and limit authenticated privileges", () => {
  const grants = read("../supabase/migrations/20261221170400_m2_least_privilege_operational_grants.sql")
    .replace(/\\s+/g, " ").toLowerCase();
  assert.ok(grants.includes("revoke all privileges on table public.vehicles, public.customers, public.reservations, public.vehicle_documents, public.reservation_extensions from public, anon, authenticated;"));
  assert.ok(grants.includes("grant select, insert, update, delete on table public.vehicles, public.customers to authenticated;"));
  assert.ok(grants.includes("grant select, update on table public.reservations to authenticated;"));
  assert.ok(grants.includes("grant select, insert, delete on table public.vehicle_documents to authenticated;"));
  assert.ok(grants.includes("grant select, insert on table public.reservation_extensions to authenticated;"));
});
