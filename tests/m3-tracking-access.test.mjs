import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(new URL("../supabase/migrations/20261224130000_tracking_in_app_access_foundation.sql", import.meta.url), "utf8");
const docs = readFileSync(new URL("../docs/TRACKING_IN_APP_ACCESS.md", import.meta.url), "utf8");

test("tracking access products are monthly and annual fulltime only", () => {
  assert.match(migration, /code in \('monthly_fulltime','annual_fulltime'\)/);
  assert.match(migration, /duration_months = 1/);
  assert.match(migration, /duration_months = 12/);
  assert.doesNotMatch(migration, /per_rental|rental_contract_id/);
  assert.match(docs, /Fulltime mensal/);
  assert.match(docs, /Fulltime anual/);
  assert.doesNotMatch(docs, /Por locação|per_rental/);
});

test("in-app access is account-wide, not tied to an individual vehicle", () => {
  const accessTable = migration.match(/create table if not exists public\.vehicle_tracking_access \(([\s\S]*?)\n\);/)?.[1] ?? "";
  assert.match(accessTable, /business_id uuid not null/);
  assert.match(accessTable, /product_id uuid not null/);
  assert.doesNotMatch(accessTable, /vehicle_id|connection_id|rental_contract_id/);
  assert.match(migration, /vehicle_tracking_access_one_active_account_fulltime_idx[\s\S]*?on public\.vehicle_tracking_access\(business_id\)/);
  assert.match(migration, /vehicle_tracking_access_product_mode_fkey[\s\S]*?references public\.tracking_access_products\(id,code\)/);
  assert.match(migration, /vehicle_tracking_access_active_window_check[\s\S]*?starts_at is not null and ends_at is not null and payment_confirmed_at is not null/);
});

test("technical vehicle links remain separate from the account entitlement", () => {
  const connectionTable = migration.match(/create table if not exists public\.vehicle_tracking_connections \(([\s\S]*?)\n\);/)?.[1] ?? "";
  assert.match(connectionTable, /vehicle_id uuid not null/);
  assert.match(connectionTable, /partner_id uuid not null/);
  assert.match(connectionTable, /external_vehicle_reference/);
  assert.match(connectionTable, /partner_verified_at/);
  assert.match(migration, /unique \(business_id,vehicle_id,partner_id\)/);
});

test("offline commission agreements and attribution are separately auditable", () => {
  assert.match(migration, /create table if not exists public\.tracking_partner_commission_agreements/);
  assert.match(migration, /status <> 'active' or signed_at is not null/);
  assert.match(migration, /conversion_commission_type/);
  assert.match(migration, /recurring_commission_type/);
  assert.match(migration, /create table if not exists public\.tracking_partner_referrals/);
  assert.match(migration, /referral_source text[\s\S]*?existing_customer/);
  assert.match(migration, /attribution_evidence text/);
  assert.match(migration, /create table if not exists public\.tracking_partner_commission_entries/);
  assert.match(migration, /entry_type text not null check \(entry_type in \('conversion','recurring'\)\)/);
  assert.match(migration, /tracking_partner_commission_one_conversion_idx/);
  assert.match(migration, /tracking_partner_commission_recurring_period_idx/);
  assert.match(migration, /tracking_partner_commission_entries_admin_read[\s\S]*?private\.is_global_admin\(\)/);
  assert.match(migration, /create policy tracking_partner_referrals_admin_read[\\s\\S]*?private\\.is_global_admin\\(\\)/);
});

test("tracking tables enforce RLS and no direct client writes", () => {
  for (const table of [
    "tracking_partners",
    "tracking_access_products",
    "vehicle_tracking_connections",
    "tracking_partner_commission_agreements",
    "tracking_partner_referrals",
    "tracking_partner_commission_entries",
    "vehicle_tracking_access",
  ]) {
    assert.match(migration, new RegExp(`alter table public\\.${table} enable row level security`));
    assert.match(migration, new RegExp(`alter table public\\.${table} force row level security`));
  }
  assert.match(migration, /revoke all on public\.tracking_partners[\s\S]*?from public, anon, authenticated/);
  assert.match(migration, /No direct client writes/);
  assert.match(docs, /Credenciais API apenas no backend/);
});
