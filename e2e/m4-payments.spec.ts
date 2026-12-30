import { expect, test } from "@playwright/test";

const chargeId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const paymentId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const contractId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const proofId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const token = "rentflow-m4-e2e-token-000000000000000000000000000000000000000000";

test("M4 end-to-end: issue charge, submit proof, reject with reason, resubmit, confirm and distribute", async ({ page }) => {
  let chargeExists = false;
  let paymentStatus = "proof_submitted";
  let rejectionReason: string | null = null;
  let proofCount = 0;
  let distribution: { beneficiary_type: string; amount: number; currency_code: string }[] = [];
  const ruleExists = true;
  let commissionWriteAttempts = 0;
  let customerSubmissionCount = 0;

  const payment = () => ({
    id: paymentId, status: paymentStatus, amount: 1000, currency_code: "MZN",
    method: "bank_transfer", provider_reference: "E2E-TRANSFER-001",
    created_at: "2026-12-25T10:00:00.000Z", rejection_reason: rejectionReason,
    proofs: proofCount ? [{ id: proofId, media_type: "application/pdf", file_size_bytes: 128, uploaded_at: "2026-12-25T10:00:00.000Z", signed_url: "http://127.0.0.1:3000/e2e-proof.pdf" }] : [],
    distributions: distribution,
  });
  const charge = () => ({
    id: chargeId, contract_id: contractId, charge_type: "rental", description: "Renda E2E",
    amount: 1000, currency_code: "MZN", due_at: null,
    status: paymentStatus === "confirmed" ? "paid" : paymentStatus === "proof_submitted" || paymentStatus === "under_review" ? "proof_submitted" : "unpaid",
    paid_amount: paymentStatus === "confirmed" ? 1000 : 0,
    pending_amount: ["proof_submitted", "under_review"].includes(paymentStatus) ? 1000 : 0,
    outstanding_amount: paymentStatus === "confirmed" ? 0 : 1000,
    payments: chargeExists && proofCount ? [payment()] : [],
  });
  const customerCharge = () => ({
    id: chargeId, charge_type: "rental", description: "Renda E2E",
    amount: 1000, currency_code: "MZN", due_at: null,
    status: charge().status, paid_amount: charge().paid_amount,
    pending_amount: charge().pending_amount, outstanding_amount: charge().outstanding_amount,
    payments: chargeExists && proofCount ? [payment()] : [],
  });

  await page.route("**/auth/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/user")) return route.fulfill({ status: 401, json: { message: "not authenticated" } });
    return route.fulfill({ status: 200, json: {} });
  });
  await page.route("**/api/core/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();
    if (path === "/api/core/contracts" && method === "GET")
      return route.fulfill({ json: { contracts: [{ id: contractId, contract_number: "RF-E2E-001", status: "issued" }] } });
    if (path === "/api/core/payment-settings" && method === "GET")
      return route.fulfill({ json: { settings: { collection_mode: "lessor_channels", api_fee_payer: "lessor_deducted" }, lessor_channels: [], platform_channels: [], business_type: "rental_operator", api_fee_rate_bps: 1200 } });
    if (path === "/api/core/charges" && method === "GET")
      return route.fulfill({ json: { charges: chargeExists ? [charge()] : [], rules: ruleExists ? [{ id: "rule-e2e", lessor_share_bps: 8000, platform_share_bps: 2000, valid_from: "2026-01-01T00:00:00.000Z", valid_until: null, currency_code: "MZN" }] : [] } });
    if (path === "/api/core/charges" && method === "POST") {
      const body = request.postDataJSON() as Record<string, unknown>;
      expect(body.contract_id).toBe(contractId);
      expect(body.charge_type).toBe("rental");
      expect(body.amount).toBe(1000);
      chargeExists = true;
      return route.fulfill({ status: 201, json: { charge_id: chargeId } });
    }
    if (path === "/api/core/distribution-rules" && method === "POST") {
      commissionWriteAttempts += 1;
      return route.fulfill({ status: 403, json: { error: "A comissão é definida exclusivamente pela administração global do RentFlow." } });
    }
    if (path === `/api/core/payments/${paymentId}` && method === "PATCH") {
      const body = request.postDataJSON() as Record<string, unknown>;
      paymentStatus = String(body.status);
      rejectionReason = typeof body.rejection_reason === "string" ? body.rejection_reason : null;
      return route.fulfill({ json: { payment_id: paymentId, status: paymentStatus } });
    }
    if (path === `/api/core/payments/${paymentId}/distribution` && method === "POST") {
      distribution = [
        { beneficiary_type: "lessor", amount: 800, currency_code: "MZN" },
        { beneficiary_type: "platform", amount: 200, currency_code: "MZN" },
      ];
      return route.fulfill({ json: { distributions: distribution } });
    }
    return route.fulfill({ status: 404, json: { error: "M4 E2E endpoint not simulated" } });
  });
  await page.route(`**/api/rental/${token}/payments`, async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({ json: { charges: chargeExists ? [customerCharge()] : [], lessor_payment: { collection_mode: "lessor_channels", channels: [{ id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", channel_type: "mpesa", label: "M-Pesa GHL", account_name: "GHL Holdings SA", account_number: "841234567", bank_name: null, branch_name: null, instructions: "Pagamento de teste" }], api_fee_payer: null, api_fee_rate_bps: 0, api_provider: null } } });
    if (route.request().method() === "POST") {
      const form = await route.request().postDataBuffer();
      expect(form).not.toBeNull();
      if (!form) throw new Error("Customer proof multipart payload is missing.");
      expect(form.toString("utf8")).toContain("charge_id");
      expect(form.toString("utf8")).toContain(chargeId);
      expect(form.toString("utf8")).toContain("payment_channel_id");
      expect(form.toString("utf8")).toContain("eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee");
      customerSubmissionCount += 1;
      proofCount += 1;
      paymentStatus = "proof_submitted";
      rejectionReason = null;
      return route.fulfill({ status: 201, json: { payment_id: paymentId, message: "Comprovativo submetido. Aguarde a validação do locador." } });
    }
    return route.fulfill({ status: 405 });
  });

  await page.goto("/e2e-m4-payments");
  await expect(page.getByTestId("m4-payments-e2e")).toBeVisible();

  await page.getByLabel("Contrato").selectOption(contractId);
  await page.getByLabel("Descrição").fill("Renda E2E");
  await page.getByLabel("Montante (MZN)").fill("1000");
  await page.getByRole("button", { name: "Criar cobrança" }).click();
  await expect(page.getByText("Renda E2E").first()).toBeVisible();

  const business = page.getByRole("region", { name: "Business finance" });
  await expect(business.getByText("Comissão definida pela plataforma")).toBeVisible();
  await expect(business.getByText(/Parcela do locador 80% · Comissão RentFlow 20%/)).toBeVisible();
  await expect(business.getByRole("button", { name: "Guardar regra" })).toHaveCount(0);
  await expect(business.getByLabel("Parcela do locador (%)")).toHaveCount(0);
  expect(commissionWriteAttempts).toBe(0);

  // The customer portal loads its charge snapshot on mount; reload after the
  // lessor creates the charge so the customer session sees the issued charge.
  await page.reload();
  await expect(page.getByTestId("m4-payments-e2e")).toBeVisible();
  const customer = page.getByRole("region", { name: "Customer payments" });
  await customer.getByLabel("Canal utilizado").selectOption("eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee");
  await customer.getByLabel("Valor transferido").fill("1000");
  await customer.getByLabel("Referência bancária").fill("E2E-TRANSFER-001");
  await customer.getByLabel("Comprovativo (PDF, JPEG ou PNG)").setInputFiles({
    name: "comprovativo.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nRentFlow E2E"),
  });
  await customer.getByRole("button", { name: "Submeter comprovativo" }).click();
  await expect(customer.getByText("Comprovativo submetido. Aguarde a validação do locador.")).toBeVisible();

  await page.reload();
  await business.getByLabel("Motivo de rejeição").fill("Comprovativo ilegível; envie uma cópia nítida.");
  await business.getByRole("button", { name: "Rejeitar" }).click();
  await expect(business.getByText("Rejeitado")).toBeVisible();

  await page.reload();
  await expect(customer.getByText("Motivo indicado pelo locador:")).toBeVisible();
  await expect(customer.getByText(/Comprovativo ilegível/)).toBeVisible();
  await customer.getByLabel("Canal utilizado").selectOption("eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee");
  await customer.getByLabel("Valor transferido").fill("1000");
  await customer.getByLabel("Referência bancária").fill("E2E-TRANSFER-002");
  await customer.getByLabel("Comprovativo (PDF, JPEG ou PNG)").setInputFiles({
    name: "comprovativo-corrigido.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\\nRentFlow E2E corrected proof"),
  });
  await customer.getByRole("button", { name: "Submeter comprovativo" }).click();
  await expect(customer.getByText("Comprovativo submetido. Aguarde a validação do locador.")).toBeVisible();
  expect(customerSubmissionCount).toBe(2);

  await page.reload();
  await business.getByRole("button", { name: "Confirmar" }).click();
  await expect(business.getByText("Confirmado").last()).toBeVisible();
  await business.getByRole("button", { name: "Calcular distribuição" }).click();
  await expect(business.getByText(/Distribuição registada:/)).toBeVisible();
  expect(distribution).toEqual([
    { beneficiary_type: "lessor", amount: 800, currency_code: "MZN" },
    { beneficiary_type: "platform", amount: 200, currency_code: "MZN" },
  ]);
  await expect(business.getByText(/não recebe, guarda nem transfere fundos/)).toBeVisible();
});
