import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(new URL("../supabase/migrations/20261223120000_m3_contract_qr_verification.sql", import.meta.url), "utf8");
const rateLimitMigration = await readFile(new URL("../supabase/migrations/20261225070000_m3_qr_verification_rate_limit.sql", import.meta.url), "utf8");
const rateLimitMigration = await readFile(new URL("../supabase/migrations/20261225070000_m3_qr_verification_rate_limit.sql", import.meta.url), "utf8");
const issueRoute = await readFile(new URL("../app/api/core/contracts/[id]/verification/route.ts", import.meta.url), "utf8");
const verifyRoute = await readFile(new URL("../app/api/verify/[token]/route.ts", import.meta.url), "utf8");
const publicPage = await readFile(new URL("../components/rental/verification-result.tsx", import.meta.url), "utf8");
const businessUI = await readFile(new URL("../components/workspace/contract-operations-manager.tsx", import.meta.url), "utf8");

test("QR registry stores only token hashes and immutable document fingerprints", () => {
  assert.ok(migration.includes("token_hash text not null unique"));
  assert.ok(migration.includes("document_hash text not null"));
  assert.ok(migration.includes("extensions.digest(v_token,'sha256')"));
  assert.ok(migration.includes("extensions.gen_random_bytes(32)"));
  assert.ok(!/token text not null/i.test(migration));
  assert.ok(migration.includes("rental_contract_certificates_audit after insert or update"));
  assert.ok(migration.includes("revoked_at is not null and revoked_by is not null"));
  assert.ok(migration.includes("on public.rental_contract_certificates(contract_id) where status='active'"));
});

test("QR RPC wrappers use a fixed empty search path and enforce tenant roles", () => {
  assert.match(migration, /create or replace function public\.issue_rental_contract_certificate\(p_contract_id uuid\)[\s\S]*?security definer set search_path=''/);
  assert.match(migration, /create or replace function public\.revoke_rental_contract_certificate\(p_contract_id uuid\)[\s\S]*?security definer set search_path=''/);
  assert.match(migration, /create or replace function public\.verify_rental_contract_certificate\(p_token text\)[\s\S]*?security definer set search_path=''/);
  assert.ok(!migration.includes("grant usage on schema private to anon"));
  assert.ok(!migration.includes("grant execute on function private.verify_rental_contract_certificate(text) to anon"));
  assert.ok(migration.includes("private.has_business_role(v_contract.business_id,array['owner','admin','manager'])"));
});

test("QR issue and revoke are authenticated and use manager-level permission checks", () => {
  assert.match(issueRoute, /createApiContext\(request\)/);
  assert.doesNotMatch(issueRoute, /getActiveBusiness\(\)|createClient\(\)/);
  assert.equal((issueRoute.match(/canManageContracts/g) || []).length, 2);
  assert.ok(issueRoute.includes("issue_rental_contract_certificate"));
  assert.ok(issueRoute.includes("revoke_rental_contract_certificate"));
  assert.ok(issueRoute.includes("NEXT_PUBLIC_APP_URL"));
  assert.ok(issueRoute.includes("VERCEL_URL"));
  assert.ok(!issueRoute.includes("new URL(request.url).origin"));
  assert.ok(issueRoute.indexOf("Domínio público de verificação não configurado") < issueRoute.indexOf("issue_rental_contract_certificate"));
});

test("Public QR verification accepts only opaque hex tokens and never caches", () => {
  assert.match(verifyRoute, /\^\[a-f0-9\]\{64\}\$/);
  assert.match(verifyRoute, /Cache-Control.*no-store/);
  assert.match(verifyRoute, /Referrer-Policy.*no-referrer/);
  assert.match(verifyRoute, /X-Robots-Tag.*noindex/);
});

test("Public QR endpoint applies distributed IP and token limits before verification", () => {
  assert.ok(verifyRoute.includes("createHmac"));
  assert.ok(verifyRoute.includes("NEXT_PRIVATE_SUPABASE_KEY"));
  assert.ok(verifyRoute.includes("verify_rental_contract_certificate_rate_limited"));
  assert.ok(verifyRoute.includes("Retry-After"));
  assert.ok(rateLimitMigration.includes("v_ip_count > 60 or v_token_count > 10"));
  assert.ok(rateLimitMigration.includes("interval '1 minute'"));
  assert.ok(rateLimitMigration.includes("revoke all on private.rental_qr_verification_rate_limits"));
  assert.ok(!rateLimitMigration.includes("grant usage on schema private to anon"));
  assert.ok(rateLimitMigration.includes("to service_role"));
  assert.ok(!rateLimitMigration.includes("to anon"));
});
test("Public QR endpoint applies distributed IP and token limits before verification", () => {
  assert.ok(verifyRoute.includes("createHmac"));
  assert.ok(verifyRoute.includes("NEXT_PRIVATE_SUPABASE_KEY"));
  assert.ok(verifyRoute.includes("verify_rental_contract_certificate_rate_limited"));
  assert.ok(verifyRoute.includes("Retry-After"));
  assert.ok(rateLimitMigration.includes("v_ip_count > 60 or v_token_count > 10"));
  assert.ok(rateLimitMigration.includes("interval '1 minute'"));
  assert.ok(rateLimitMigration.includes("revoke all on private.rental_qr_verification_rate_limits"));
  assert.ok(!rateLimitMigration.includes("grant usage on schema private to anon"));
});
test("Public QR response and UI do not disclose customer personal information", () => {
  assert.ok(migration.includes("document_fingerprint"));
  assert.ok(migration.includes("Não comprova propriedade"));
  assert.doesNotMatch(publicPage, /customer_name|phone|email|document_number|registration_number/);
  assert.match(publicPage, /Não foi possível verificar/);
});

test("Business contract operations expose QR issue and revoke controls", () => {
  assert.match(businessUI, /Emitir QR de verificação/);
  assert.match(businessUI, /Revogar QR/);
  assert.match(businessUI, /verification/);
});
