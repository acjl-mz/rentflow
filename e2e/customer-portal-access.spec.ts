import { expect, test } from "@playwright/test";
import { randomBytes } from "node:crypto";

test("tenant portal rejects malformed and unknown bearer links without caching or disclosure", async ({ request, page }) => {
  const malformed = "invalid-token";
  const unknown = randomBytes(32).toString("base64url");

  const malformedPortal = await page.goto(`/rental/${malformed}`);
  expect(malformedPortal?.status()).toBe(404);

  const malformedApi = await request.get(`/api/rental/${malformed}`);
  expect(malformedApi.status()).toBe(404);
  expect(malformedApi.headers()["cache-control"]).toContain("no-store");
  expect(await malformedApi.json()).toEqual({ error: "Ligação inválida ou expirada." });

  const unknownPortalApi = await request.get(`/api/rental/${unknown}`);
  expect(unknownPortalApi.status()).toBe(404);
  expect(unknownPortalApi.headers()["cache-control"]).toContain("no-store");
  expect(await unknownPortalApi.json()).toEqual({ error: "Ligação inválida ou expirada." });

  const unknownPayments = await request.get(`/api/rental/${unknown}/payments`);
  expect(unknownPayments.status()).toBe(404);
  expect(unknownPayments.headers()["cache-control"]).toContain("no-store");

  const malformedEvidence = await request.post(`/api/rental/${malformed}/evidence`);
  expect(malformedEvidence.status()).toBe(404);
  expect(malformedEvidence.headers()["cache-control"]).toContain("no-store");

  const malformedPayment = await request.post(`/api/rental/${malformed}/payments`);
  expect(malformedPayment.status()).toBe(404);
  expect(malformedPayment.headers()["cache-control"]).toContain("no-store");
});
