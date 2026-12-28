/* eslint-disable @typescript-eslint/no-explicit-any -- Supabase integration fixture uses the migrated local database schema. */
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";

const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const serviceKey = process.env.NEXT_PRIVATE_SUPABASE_KEY!;
const adminEmail = process.env.ADMIN_E2E_EMAIL!;
const adminPassword = process.env.ADMIN_E2E_PASSWORD!;
const service: any = createClient(baseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const assertOk = (result: any, label: string): any => {
  if (result.error || result.data == null) throw new Error(label + ": " + (result.error?.message ?? "empty result"));
  return result.data;
};

test("M5 real Web accounting journey persists ledger, sandbox settlement, reconciliation and reversal", async ({ page }) => {
  test.setTimeout(180_000);
  expect(baseUrl).toBeTruthy();
  expect(anonKey).toBeTruthy();
  expect(serviceKey).toBeTruthy();
  expect(adminEmail).toBeTruthy();
  expect(adminPassword).toBeTruthy();

  const email = "rentflow-m5-" + randomBytes(6).toString("hex") + "@example.test";
  const password = randomBytes(24).toString("hex");
  let userId: string | null = null;
  let businessId: string | null = null;
  const evidence: Record<string, unknown> = {
    schema: "rentflow.m5.accounting-persistence.v1",
    environment: "isolated local Supabase CI",
    test_status: "running",
    checks: {},
  };
  const checks = evidence.checks as Record<string, unknown>;

  try {
    const created = assertOk(await service.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { full_name: "RentFlow M5 Accounting E2E" },
    }), "create authenticated owner");
    userId = created.user.id;

    const client: any = createClient(baseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    assertOk(await client.auth.signInWithPassword({ email, password }), "authenticate owner");

    const business = assertOk(await service.from("businesses").insert({
      name: "RentFlow M5 " + randomBytes(3).toString("hex"),
      created_by: userId, currency_code: "MZN", country_code: "MZ", timezone: "Africa/Maputo",
    }).select("id").single(), "create isolated business");
    businessId = business.id;
    const membership = assertOk(await service.from("business_memberships")
      .select("role,status").eq("business_id", businessId).eq("user_id", userId).single(), "read owner membership");
    expect(membership).toMatchObject({ role: "owner", status: "active" });

    const admin = createClient(baseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    assertOk(await admin.auth.signInWithPassword({ email: adminEmail, password: adminPassword }), "authenticate global administrator");
    const templateId = assertOk(await admin.rpc("create_rental_contract_template", {
      p_business_id: null, p_name: "M5 system template " + randomBytes(4).toString("hex"),
      p_description: "Technical fixture for isolated accounting acceptance",
    }), "create system contract template");
    const templateVersionId = assertOk(await admin.rpc("publish_rental_contract_template", {
      p_template_id: templateId, p_title: "M5 E2E contract",
      p_body: "Contract {{contract_number}} for {{customer_name}}. Vehicle {{vehicle}}.",
    }), "publish system contract template");

    const customer = assertOk(await client.from("customers").insert({
      business_id: businessId, full_name: "M5 Accounting Customer", phone: "+258840000001",
      email: email.replace("rentflow-", "customer-"), document_type: "id", document_number: "M5-" + randomBytes(4).toString("hex"),
    }).select("id").single(), "create customer");
    const vehicle = assertOk(await client.from("vehicles").insert({
      business_id: businessId, registration_number: "M5-" + randomBytes(3).toString("hex").toUpperCase(),
      make: "Toyota", model: "Corolla", manufacture_year: 2022, color: "Branco",
      transmission: "automatic", fuel_type: "petrol", seats: 5, daily_rate: 1000, status: "available",
    }).select("id").single(), "create vehicle");
    const reservationId = assertOk(await client.rpc("create_reservation", {
      p_business_id: businessId, p_vehicle_id: vehicle.id, p_customer_id: customer.id,
      p_start_at: new Date(Date.now() + 86400000).toISOString(),
      p_end_at: new Date(Date.now() + 3 * 86400000).toISOString(), p_notes: "M5 accounting acceptance",
    }), "create reservation");
    const contractId = assertOk(await client.rpc("create_rental_contract", {
      p_business_id: businessId, p_reservation_id: reservationId,
    }), "create contract");
    assertOk(await client.rpc("issue_rental_contract_from_template", {
      p_contract_id: contractId, p_template_version_id: templateVersionId,
    }), "issue system-template contract");
    const chargeId = assertOk(await client.rpc("create_rental_charge", {
      p_business_id: businessId, p_contract_id: contractId, p_charge_type: "rental",
      p_description: "M5 confirmed receipt fixture", p_amount: 1000,
      p_due_at: new Date(Date.now() + 4 * 86400000).toISOString(),
    }), "create charge");

    // Technical-only 50/50 fixture for exercising the M5 ledger invariant.
    // It is not a commercial commission policy or a proposed production rate.
    const rule = assertOk(await service.from("rental_distribution_rules").insert({
      business_id: businessId, currency_code: "MZN", lessor_share_bps: 5000,
      platform_share_bps: 5000, valid_from: new Date().toISOString(), created_by: userId,
    }).select("id").single(), "create isolated accounting allocation fixture");
    const payment = assertOk(await service.from("rental_payment_transactions").insert({
      business_id: businessId, charge_id: chargeId, method: "bank_transfer", status: "confirmed",
      amount: 1000, currency_code: "MZN", idempotency_key: "m5-e2e:" + randomBytes(8).toString("hex"),
      created_by: userId, confirmed_by: userId, confirmed_at: new Date().toISOString(),
      provider_payload: { source: "m5-accounting-e2e", funds_moved: false },
    }).select("id").single(), "seed confirmed receipt in isolated database");
    const distributions = assertOk(await service.from("rental_payment_distributions").insert([
      { business_id: businessId, charge_id: chargeId, payment_transaction_id: payment.id, rule_id: rule.id, beneficiary_type: "lessor", amount: 500, currency_code: "MZN" },
      { business_id: businessId, charge_id: chargeId, payment_transaction_id: payment.id, rule_id: rule.id, beneficiary_type: "platform", amount: 500, currency_code: "MZN" },
    ]).select("id,beneficiary_type,amount"), "seed balanced accounting allocations");
    expect(distributions).toHaveLength(2);

    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Palavra-passe").fill(password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/app/);
    await expect(page.getByText("WORKSPACE ACTIVO", { exact: true })).toBeVisible();
    await page.goto("/app/accounting");
    await expect(page.getByRole("heading", { name: "Contabilidade e liquidações" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Lançar no ledger/ })).toBeVisible();
    await page.screenshot({ path: "test-results/m5-accounting-real-overview.png", fullPage: true });

    await page.getByRole("button", { name: /Lançar no ledger/ }).click();
    await expect(page.getByText("Operação registada. A carteira foi actualizada.")).toBeVisible();
    const ledger = assertOk(await service.from("rental_accounting_ledger_entries")
      .select("id,account_code,entry_side,amount,metadata").eq("business_id", businessId), "independent ledger read");
    expect(ledger).toHaveLength(4);
    expect(ledger.reduce((sum: number, row: any) => sum + Number(row.entry_side === "debit" ? row.amount : 0), 0)).toBe(1000);
    expect(ledger.reduce((sum: number, row: any) => sum + Number(row.entry_side === "credit" ? row.amount : 0), 0)).toBe(1000);
    expect(ledger.every((row: any) => row.metadata?.funds_moved === false)).toBe(true);
    checks.ledger = { passed: true, entry_count: ledger.length, debits_mzn: 1000, credits_mzn: 1000, independently_reread: true, funds_moved: false };

    const verificationControls = page.getByRole("button", { name: "Verificar" });
    if (await verificationControls.count()) {
      // A beneficiary without registered payout details must remain unverified;
      // the disabled action is an intentional safety gate, not a failed workflow.
      await expect(verificationControls.first()).toBeDisabled();
    }
    const verified = assertOk(await service.from("rental_financial_beneficiaries")
      .select("id,beneficiary_type,verification_status,verified_by").eq("business_id", businessId), "independent beneficiary verification read");
    expect(verified).toHaveLength(2);
    expect(verified.every((row: any) => row.verification_status !== "verified" && row.verified_by == null)).toBe(true);
    checks.beneficiaries = { passed: true, count: verified.length, unverified_without_payout_details: true, unsafe_verification_blocked: true };

    await page.getByRole("tab", { name: /Liquidações/ }).click();
    await expect(page.locator(".accounting-settlement")).toHaveCount(2);
    await page.screenshot({ path: "test-results/m5-accounting-real-settlements.png", fullPage: true });

    const lessor = verified.find((row: any) => row.beneficiary_type === "lessor");
    const settlement = assertOk(await service.from("rental_settlements")
      .select("id,amount,status,execution_mode").eq("business_id", businessId).eq("beneficiary_id", lessor.id).single(), "independent settlement read");
    expect(settlement.execution_mode).toBe("sandbox");
    expect(settlement.status).toBe("calculated");

    const lessorCard = page.locator(".accounting-settlement").filter({ hasText: "LOCADOR" });
    await lessorCard.getByRole("button", { name: "Simular sucesso" }).click();
    await expect(lessorCard.getByText("Sucesso simulado")).toBeVisible();
    const attempt = assertOk(await service.from("rental_settlement_attempts")
      .select("status,provider_code,response_payload").eq("settlement_id", settlement.id).single(), "independent settlement attempt read");
    expect(attempt).toMatchObject({ status: "succeeded", provider_code: "sandbox_simulator" });
    expect(attempt.response_payload).toMatchObject({ simulated: true, funds_moved: false });
    checks.sandbox_attempt = { passed: true, status: attempt.status, funds_moved: false };

    await lessorCard.getByRole("button", { name: "Reconciliar" }).click();
    await expect(lessorCard.getByText("Conciliado")).toBeVisible();
    const reconciliation = assertOk(await service.from("rental_settlement_reconciliations")
      .select("status,expected_amount,observed_amount").eq("settlement_id", settlement.id).single(), "independent reconciliation read");
    expect(reconciliation).toMatchObject({ status: "matched", expected_amount: 500, observed_amount: 500 });
    checks.reconciliation = { passed: true, status: reconciliation.status, independently_reread: true };

    await lessorCard.getByRole("button", { name: "Reverter integralmente" }).click();
    await expect(lessorCard.getByText("Revertida")).toBeVisible();
    const reversal = assertOk(await service.from("rental_settlement_reversals")
      .select("id,amount,reason,status").eq("settlement_id", settlement.id).single(), "independent reversal read");
    expect(reversal).toMatchObject({ amount: 500, status: "recorded" });
    const reversalEntries = assertOk(await service.from("rental_accounting_ledger_entries")
      .select("entry_side,amount,source_type,metadata").eq("source_id", reversal.id), "independent reversal ledger read");
    expect(reversalEntries).toHaveLength(2);
    expect(reversalEntries.reduce((sum: number, row: any) => sum + Number(row.entry_side === "debit" ? row.amount : 0), 0)).toBe(500);
    expect(reversalEntries.reduce((sum: number, row: any) => sum + Number(row.entry_side === "credit" ? row.amount : 0), 0)).toBe(500);
    expect(reversalEntries.every((row: any) => row.source_type === "settlement_reversal" && row.metadata?.funds_moved === false)).toBe(true);
    checks.reversal = { passed: true, reversal_id: reversal.id, compensating_entries: 2, independently_reread: true, funds_moved: false };

    await page.getByRole("tab", { name: /Livro de movimentos/ }).click();
    await expect(page.getByRole("heading", { name: "Livro contabilístico" })).toBeVisible();
    await page.screenshot({ path: "test-results/m5-accounting-real-ledger.png", fullPage: true });
  } finally {
    evidence.test_status = test.info().status ?? "unknown";
    evidence.completed_at = new Date().toISOString();
    await test.info().attach("rentflow-m5-accounting-persistence.json", {
      body: Buffer.from(JSON.stringify(evidence, null, 2)), contentType: "application/json",
    });
    if (businessId) await service.from("businesses").delete().eq("id", businessId);
    if (userId) await service.auth.admin.deleteUser(userId);
  }
});
