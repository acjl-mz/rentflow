import test from "node:test";
import assert from "node:assert/strict";
import { getAuthCallbackUrl, getSafeNextPath } from "../lib/auth/redirect.ts";

test("accepts a safe local path and preserves query and hash", () => {
  assert.equal(getSafeNextPath("/app/account?tab=profile#contact"), "/app/account?tab=profile#contact");
});

test("falls back for missing, protocol-relative and external redirect targets", () => {
  assert.equal(getSafeNextPath(null), "/app");
  assert.equal(getSafeNextPath("//attacker.example/path"), "/app");
  assert.equal(getSafeNextPath("https://attacker.example/path"), "/app");
  assert.equal(getSafeNextPath("/\\\\attacker.example"), "/app");
});

test("uses a trusted configured site origin for auth callbacks", () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = "https://rentflow.example";
  try {
    const callback = new URL(getAuthCallbackUrl("/reset-password", "http://localhost:3000"));
    assert.equal(callback.origin, "https://rentflow.example");
    assert.equal(callback.pathname, "/auth/callback");
    assert.equal(callback.searchParams.get("next"), "/reset-password");
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test("ignores an invalid configured site origin", () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = "javascript:alert(1)";
  try {
    const callback = new URL(getAuthCallbackUrl("/app", "http://localhost:3000"));
    assert.equal(callback.origin, "http://localhost:3000");
    assert.equal(callback.pathname, "/auth/callback");
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});
