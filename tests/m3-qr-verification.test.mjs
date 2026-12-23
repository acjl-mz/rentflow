import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(new URL("../supabase/migrations/20261223120000_m3_contract_qr_verification.sql", import.meta.url), "utf8");
const issueRoute = await readFile(new URL("../app/api/core/contracts/[id]/verification/route.ts", import.meta.url), "utf8");
const verifyRoute = await readFile(new URL("../app/api/verify/[token]/route.ts", import.meta.url), "utf8");
const publicPage = await readFile(new URL("../components/rental/verification-result.tsx", import.meta.url), "utf8");
const businessUI = await readFile(new URL("../components/workspace/contract-operations-manager.tsx", import.meta.url), "utf8");

test("QR registry stores only SHA-256 token hashes and immutable document fingerprints", () => {
  assert.match(migration, /token_hash text not null unique check\(token_hash ~ '\^\[0-9a-f\]\{64\}\$'\)/);
  assert.match(migration, /document_hash text not null check/);
  assert.match(migration, /extensions\.digest\(v_token,'sha256'\)/);
  assert.doesNotMatch(migration, /token text not null/i);
  assert.match(migration, /grant usage on schema private to anon/i);
  assert.match(migration, /grant execute on function private\.verify_rental_contract_certificate\(text\) to anon/i);
  assert.match(migration, /revoke all on function private\.verify_rental_contract_certificate\(text\) from public,authenticated/i);
  assert.match(migration, /rental_contract_certificates_audit after insert or update/i);
  assert.match(migration, /create or replace function public\\.verify_rental_contract_certificate\\(p_token text\\)[\\s\\S]*?security definer[\\s\\S]*?as \\\$\\\\\\$ select private\\.verify_rental_contract_certificate\\(p_token\\); \\\$\\\\\\$;/i);
  assert.doesNotMatch(migration, /grant usage on schema private to anon/i);
  assert.doesNotMatch(migration, /grant execute on function private\\.verify_rental_contract_certificate\\(text\\) to anon/i);
});

test("QR issue and revoke are authenticated and role-gated", () => {
  assert.match(issueRoute, /supabase\.auth\.getUser\(\)/);
  assert.match(issueRoute, /getBusinessPermissions\(business\.role\)\.canDecideExtensions/);
  assert.match(issueRoute, /issue_rental_contract_certificate/);
  assert.match(issueRoute, /revoke_rental_contract_certificate/);
});

test("Public QR verification accepts only opaque hex tokens and never caches", () => {
  assert.match(verifyRoute, /\^\[a-f0-9\]\{64\}\$/);
  assert.match(verifyRoute, /Cache-Control.*no-store/);
  assert.match(verifyRoute, /Referrer-Policy.*no-referrer/);
  assert.match(verifyRoute, /X-Robots-Tag.*noindex/);
});

test("Public QR response and UI do not disclose customer personal information", () => {
  assert.match(migration, /document_fingerprint/);
  assert.match(migration, /Não comprova propriedade/);
  assert.doesNotMatch(publicPage, /customer_name|phone|email|document_number|registration_number/);
  assert.match(publicPage, /Não foi possível verificar/);
});

test("Business contract operations expose QR issue and revoke controls", () => {
  assert.match(businessUI, /Emitir QR de verificação/);
  assert.match(businessUI, /Revogar QR/);
  assert.match(businessUI, /verification/);
});
