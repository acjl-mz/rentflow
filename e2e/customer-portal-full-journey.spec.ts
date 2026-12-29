import { expect, test } from "@playwright/test";

const token = "RentFlowPortalE2E0123456789abcdefghijklmnopqrstuvwxyzABC";
const contractId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const inspectionId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const chargeId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const paymentId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const evidenceId = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const contractAccessPath = `**/api/core/contracts/${contractId}/access-link`;

test("customer portal full journey: issue/revoke link, inspect, upload proof/evidence and resolve review history", async ({ page }) => {
  let linkActive = false;
  let linkExpiresAt = "";
  let paymentStatus = "unpaid";
  let reviewStatus = "recorded";
  let evidenceCount = 0;
  let proofCount = 0;
  let reviewCount = 0;

  const portalPayload = () => ({
    contract: {
      contract_number: "RF-E2E-PORTAL-001", status: "issued",
      snapshot: {}, document_title: "Contrato de aluguer E2E",
      document_body: "Condições do contrato de teste.",
      document_hash: "a".repeat(64), issued_at: "2026-12-27T08:00:00.000Z", current_version: 1,
    },
    inspections: [{
      id: inspectionId, inspection_type: "handover", status: reviewStatus,
      odometer_km: 45000, fuel_percent: 75, checklist: { bodywork: true, tyres: true },
      notes: "Inspecção inicial.", recorded_at: "2026-12-27T08:00:00.000Z",
      review_deadline: reviewStatus === "review_requested" ? "2026-12-29T08:00:00.000Z" : null,
      review_reason: reviewCount ? "Quero rever o risco na porta." : null,
      review_history: reviewCount ? [{
        reason: "Quero rever o risco na porta.", status: reviewStatus === "review_resolved" ? "resolved" : "open",
        requested_at: "2026-12-27T08:30:00.000Z", deadline_at: "2026-12-29T08:30:00.000Z",
        resolution: reviewStatus === "review_resolved" ? "Fotografia revista; registo actualizado." : null,
        resolved_at: reviewStatus === "review_resolved" ? "2026-12-27T09:00:00.000Z" : null,
      }] : [],
      revisions: reviewStatus === "review_resolved" ? [{
        revision_number: 1, odometer_km: 45000, fuel_percent: 75,
        checklist: { bodywork: false, tyres: true }, notes: "Risco confirmado.",
        revision_reason: "Revisão fundamentada.", changed_at: "2026-12-27T09:00:00.000Z",
      }] : [],
      evidence: evidenceCount ? [{
        id: evidenceId, caption: "Porta traseira", media_type: "image/png",
        uploaded_at: "2026-12-27T08:20:00.000Z",
      }] : [],
    }],
  });

  const paymentsPayload = () => ({
    charges: [{
      id: chargeId, charge_type: "rental", description: "Renda de Dezembro",
      amount: 1000, currency_code: "MZN", due_at: "2026-12-31T00:00:00.000Z",
      status: paymentStatus === "confirmed" ? "paid" : "unpaid",
      paid_amount: paymentStatus === "confirmed" ? 1000 : 0,
      pending_amount: proofCount ? 1000 : 0, outstanding_amount: paymentStatus === "confirmed" ? 0 : 1000,
      payments: proofCount ? [{
        id: paymentId, method: "bank_transfer", status: paymentStatus, amount: 1000,
        currency_code: "MZN", created_at: "2026-12-27T08:15:00.000Z",
        provider_reference: "E2E-PORTAL-001", rejection_reason: null,
      }] : [],
    }],
    lessor_payment: {
      collection_mode: "lessor_channels",
      channels: [{ id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", channel_type: "mpesa", label: "M-Pesa E2E", account_name: "Locador E2E", account_number: "841234567", bank_name: null, branch_name: null, instructions: "Canal de teste" }],
      api_fee_payer: null, api_fee_rate_bps: 0, api_provider: null,
    },
  });

  await page.route(contractAccessPath, async route => {
    if (route.request().method() === "POST") {
      linkActive = true;
      linkExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      return route.fulfill({ status: 201, json: { url: `http://127.0.0.1:3000/rental/${token}`, expires_at: linkExpiresAt } });
    }
    if (route.request().method() === "DELETE") {
      linkActive = false;
      return route.fulfill({ status: 200, json: { revoked: 1 } });
    }
    return route.fulfill({ status: 405 });
  });
  await page.route(`**/api/rental/${token}`, async route => {
    if (!linkActive) return route.fulfill({ status: 404, json: { error: "Ligação inválida ou expirada." }, headers: { "Cache-Control": "no-store, private" } });
    if (route.request().method() === "POST") {
      reviewCount += 1;
      reviewStatus = "review_requested";
      return route.fulfill({ status: 201, json: { review_id: "review-e2e", message: "Pedido registado. O locador dispõe de 48 horas para actualizar o registo." } });
    }
    return route.fulfill({ status: 200, json: portalPayload(), headers: { "Cache-Control": "no-store, private" } });
  });
  await page.route(`**/api/rental/${token}/payments`, async route => {
    if (route.request().method() === "POST") {
      const buffer = await route.request().postDataBuffer();
      expect(buffer).not.toBeNull();
      const body = buffer?.toString("utf8") ?? "";
      expect(body).toContain(chargeId);
      expect(body).toContain("E2E-PORTAL-001");
      proofCount += 1;
      paymentStatus = "proof_submitted";
      return route.fulfill({ status: 201, json: { payment_id: paymentId, message: "Comprovativo submetido. Aguarde a validação do locador." } });
    }
    return route.fulfill({ status: 200, json: paymentsPayload(), headers: { "Cache-Control": "no-store, private" } });
  });
  await page.route(`**/api/rental/${token}/evidence`, async route => {
    expect(route.request().method()).toBe("POST");
    const buffer = await route.request().postDataBuffer();
    expect(buffer).not.toBeNull();
    const body = buffer?.toString("utf8") ?? "";
    expect(body).toContain(inspectionId);
    evidenceCount += 1;
    return route.fulfill({ status: 201, json: { evidence_id: evidenceId, message: "Fotografia adicionada ao histórico da inspecção." } });
  });

  // Establish the app origin before exercising the contract manager API.
  await page.goto("/");
  // Exercise the contract manager's access-link API contract and seven-day expiry.
  const issued = await page.evaluate(async ({ contractId }) => {
    const response = await fetch(`/api/core/contracts/${contractId}/access-link`, { method: "POST" });
    return { status: response.status, body: await response.json() };
  }, { contractId });
  expect(issued.status).toBe(201);
  expect(new Date(issued.body.expires_at).getTime() - Date.now()).toBeGreaterThan(6 * 24 * 60 * 60 * 1000);
  expect(new Date(issued.body.expires_at).getTime() - Date.now()).toBeLessThanOrEqual(7 * 24 * 60 * 60 * 1000 + 1000);
  expect(linkActive).toBe(true);

  await page.goto(`/rental/${token}`);
  await expect(page.getByRole("heading", { name: "Contrato de aluguer E2E" })).toBeVisible();
  await expect(page.getByText("Registo de entrega")).toBeVisible();
  await expect(page.getByText("45 000 km").or(page.getByText(/45.?000 km/))).toBeVisible();

  // Submit proof and confirm that the portal refreshes the payment snapshot.
  await page.getByLabel("Canal utilizado").selectOption("eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee");
  await page.getByLabel("Valor transferido").fill("1000");
  await page.getByLabel("Referência bancária").fill("E2E-PORTAL-001");
  await page.getByLabel("Comprovativo (PDF, JPEG ou PNG)").setInputFiles({
    name: "proof.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\\nRentFlow E2E"),
  });
  await page.getByRole("button", { name: "Submeter comprovativo" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Comprovativo submetido" })).toBeVisible();
  await expect.poll(() => proofCount).toBe(1);

  // Upload a customer inspection photo; the original inspection remains visible.
  await page.getByLabel("Adicionar fotografia à inspecção").setInputFiles({
    name: "inspection.png", mimeType: "image/png",
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
  });
  await page.getByLabel("Legenda (opcional)").fill("Porta traseira");
  await page.getByRole("button", { name: "Enviar fotografia" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Fotografia adicionada" })).toBeVisible();
  await expect(page.getByText("1 evidência(s) associada(s)")).toBeVisible();

  // Request review and verify the 48-hour notice and immutable history surface.
  await page.getByLabel("Discorda deste registo? Indique os pontos a rever").fill("Quero rever o risco na porta.");
  await page.getByRole("button", { name: "Pedir revisão" }).click();
  await expect(page.getByRole("status").filter({ hasText: "48 horas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Histórico de revisões" })).toBeVisible();

  // Simulate the lessor's final update; the portal must show it as a new revision.
  reviewStatus = "review_resolved";
  await page.reload();
  await expect(page.getByText("Actualização final #1")).toBeVisible();
  await expect(page.getByText("Fotografia revista; registo actualizado.")).toBeVisible();

  // Revoke the access link and prove the bearer link no longer opens.
  const revoked = await page.evaluate(async ({ contractId }) => {
    const response = await fetch(`/api/core/contracts/${contractId}/access-link`, { method: "DELETE" });
    return { status: response.status, body: await response.json() };
  }, { contractId });
  expect(revoked.status).toBe(200);
  expect(revoked.body.revoked).toBe(1);
  expect(linkActive).toBe(false);
  await page.reload();
  await expect(page.locator('p[role="alert"]')).toHaveText("Ligação inválida ou expirada.");
});
