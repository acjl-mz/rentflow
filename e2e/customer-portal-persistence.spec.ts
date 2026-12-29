/* eslint-disable @typescript-eslint/no-explicit-any -- Supabase test schema is intentionally dynamic; RPC contracts are exercised against the migrated local database. */
import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";

const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const serviceKey = process.env.NEXT_PRIVATE_SUPABASE_KEY!;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3000";
const adminEmail = process.env.ADMIN_E2E_EMAIL!;
const adminPassword = process.env.ADMIN_E2E_PASSWORD!;

const service = createClient(baseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00]);
const pdf = Buffer.from("%PDF-1.7\nRentFlow persistence acceptance\n");
const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");
const token = () => randomBytes(32).toString("base64url");
const assertOk = (result: any, label: string): any => {
  if (result.error || result.data == null) throw new Error(label + ": " + (result.error?.message ?? "empty result"));
  return result.data;
};


function createLegacyPrivateTemplateVersion(businessId: string, ownerId: string): string {
  const dbUrl = process.env.DB_URL;
  if (!dbUrl) throw new Error("DB_URL is required for the isolated legacy-template fixture");
  const name = "Private legacy " + randomBytes(4).toString("hex");
  const title = "Template privado A";
  const body = "Privado de A — {{contract_number}}";
  // Legacy private templates can exist historically, but current tenant APIs
  // correctly prohibit creating or publishing them. Seed this compatibility
  // fixture through the isolated local Postgres superuser connection.
  const sql = String.raw`select set_config('request.jwt.claim.sub', :'owner_id', false);
with template as (
  insert into public.rental_contract_templates (business_id, name, description, status, current_version, created_by)
  values (:'business_id'::uuid, :'template_name', 'Fixture legado privado para teste de isolamento', 'active', 1, :'owner_id'::uuid)
  returning id, business_id
), version as (
  insert into public.rental_contract_template_versions
    (business_id, template_id, version_number, title, body, content_hash, published_by)
  select business_id, id, 1, :'template_title', :'template_body', :'content_hash', :'owner_id'::uuid
    from template
  returning id
)
select id from version;`;
  const output = execFileSync("psql", [
    dbUrl, "-X", "-A", "-t", "-v", "ON_ERROR_STOP=1",
    "-v", "business_id=" + businessId,
    "-v", "owner_id=" + ownerId,
    "-v", "template_name=" + name,
    "-v", "template_title=" + title,
    "-v", "template_body=" + body,
    "-v", "content_hash=" + createHash("sha256").update(title + "\n" + body).digest("hex"),
  ], { input: sql, encoding: "utf8" }).trim();
  const versionId = output.split(/\r?\n/).filter(Boolean).at(-1);
  if (!versionId || !/^[0-9a-f-]{36}$/i.test(versionId)) {
    throw new Error("Could not seed the isolated legacy private template version: " + output);
  }
  return versionId;
}

type Scenario = {
  userId: string;
  email: string;
  password: string;
  client: any;
  businessId: string;
  customerId: string;
  vehicleId: string;
  reservationId: string;
  contractId: string;
  inspectionId: string;
  chargeId: string;
  paymentChannelId: string;
  accessToken: string;
  accessLinkId: string;
};

async function createScenario(label: string, templateVersionId: string): Promise<Scenario> {
  const email = "rentflow-" + label + "-" + randomBytes(5).toString("hex") + "@example.test";
  const password = randomBytes(24).toString("hex");
  const created = assertOk(await service.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: "RentFlow " + label },
  }), "create authenticated business user");
  const client = createClient(baseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  assertOk(await client.auth.signInWithPassword({ email, password }), "authenticate business user");

  const business = assertOk(await service.from("businesses").insert({
    name: "RentFlow " + label + " " + randomBytes(3).toString("hex"),
    created_by: created.user.id, currency_code: "MZN", country_code: "MZ", timezone: "Africa/Maputo",
  }).select("id").single(), "create test business");

  const paymentChannel = assertOk(await (service.from("rental_business_payment_channels" as any) as any).insert({
    business_id: business.id, channel_type: "mpesa", label: "M-Pesa E2E",
    account_name: "Locador E2E", account_number: "841234567",
    instructions: "Canal de pagamento sintético para teste E2E", created_by: created.user.id,
  }).select("id").single(), "create isolated lessor payment channel");

  const ownerMembership = assertOk(await service.from("business_memberships")
    .select("id,role,status").eq("business_id", business.id).eq("user_id", created.user.id).single(),
  "verify automatically assigned business owner");
  if (ownerMembership.role !== "owner" || ownerMembership.status !== "active") {
    throw new Error("new business owner membership is not active");
  }

  const customer = assertOk(await client.from("customers").insert({
    business_id: business.id, full_name: "Cliente " + label, phone: "+258840000001",
    email: email.replace("rentflow-", "customer-"), document_type: "id", document_number: "TEST-" + label,
  }).select("id").single(), "create customer");
  const vehicle = assertOk(await client.from("vehicles").insert({
    business_id: business.id, registration_number: "TST-" + randomBytes(3).toString("hex").toUpperCase(),
    make: "Toyota", model: "Corolla", manufacture_year: 2022, color: "Branco",
    transmission: "automatic", fuel_type: "petrol", seats: 5, daily_rate: 1000, status: "available",
  }).select("id").single(), "create vehicle");

  const reservationId = assertOk(await client.rpc("create_reservation", {
    p_business_id: business.id, p_vehicle_id: vehicle.id, p_customer_id: customer.id,
    p_start_at: new Date(Date.now() + 86400000).toISOString(),
    p_end_at: new Date(Date.now() + 3 * 86400000).toISOString(), p_notes: "Reserva E2E persistente",
  }), "create reservation");
  const contractId = assertOk(await client.rpc("create_rental_contract", {
    p_business_id: business.id, p_reservation_id: reservationId,
  }), "create draft contract");
  assertOk(await client.rpc("issue_rental_contract_from_template", {
    p_contract_id: contractId, p_template_version_id: templateVersionId,
  }), "issue contract from business template");
  const inspectionId = assertOk(await client.rpc("record_rental_vehicle_inspection", {
    p_contract_id: contractId, p_type: "handover", p_odometer: 45000, p_fuel: 75,
    p_checklist: { bodywork: true, tyres: true, lights: true }, p_notes: "Registo original imutável do teste",
  }), "record handover inspection");
  const chargeId = assertOk(await client.rpc("create_rental_charge", {
    p_business_id: business.id, p_contract_id: contractId, p_charge_type: "rental",
    p_description: "Renda E2E persistente", p_amount: 2000,
    p_due_at: new Date(Date.now() + 4 * 86400000).toISOString(),
  }), "create charge");

  const accessToken = token();
  const accessLinkId = assertOk(await client.rpc("create_rental_customer_access_link", {
    p_contract_id: contractId, p_token_hash: sha(Buffer.from(accessToken)),
    p_expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
  }), "create seven-day customer access link");

  return {
    userId: created.user.id, email, password, client, businessId: business.id,
    customerId: customer.id, vehicleId: vehicle.id, reservationId, contractId,
    inspectionId, chargeId, paymentChannelId: paymentChannel.id, accessToken, accessLinkId,
  };
}

async function api(path: string, init?: RequestInit) {
  return fetch(siteUrl + path, { ...init, headers: { ...(init?.headers ?? {}), "Cache-Control": "no-store" } });
}

test("M3 portal Web journey: real UI, authenticated businesses, Postgres/Storage and negative access", async ({ page, browser }) => {
  const testInfo = test.info();
  test.setTimeout(180_000);
  expect(baseUrl).toBeTruthy();
  expect(anonKey).toBeTruthy();
  expect(serviceKey).toBeTruthy();
  expect(adminEmail).toBeTruthy();
  expect(adminPassword).toBeTruthy();

  // System templates are platform-owned in M7; create/publish through the seeded global admin.
  const platformAdmin = createClient(baseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  assertOk(await platformAdmin.auth.signInWithPassword({ email: adminEmail, password: adminPassword }),
    "authenticate seeded global administrator");
  const templateId = assertOk(await platformAdmin.rpc("create_rental_contract_template", {
    p_business_id: null, p_name: "E2E System " + randomBytes(5).toString("hex"),
    p_description: "Template oficial para aceitação integrada do portal",
  }), "global administrator creates system contract template");
  const templateVersionId = assertOk(await platformAdmin.rpc("publish_rental_contract_template", {
    p_template_id: templateId, p_title: "Contrato E2E", p_body: "Contrato {{contract_number}} para {{customer_name}}. Veículo: {{vehicle}}.",
  }), "global administrator publishes system contract template");

  const first = await createScenario("lessor-a", templateVersionId);
  const firstContractAtIssue = assertOk(await service.from("rental_contracts")
    .select("id,contract_number,template_version_id,document_title,document_body,document_hash")
    .eq("id", first.contractId).single(), "read first issued contract snapshot");
  const firstIssuedVersion = assertOk(await service.from("rental_contract_versions")
    .select("version_number,content,content_hash")
    .eq("contract_id", first.contractId).single(), "read first immutable contract version");
  expect(firstContractAtIssue.template_version_id).toBe(templateVersionId);
  expect(firstContractAtIssue.document_title).toBe("Contrato E2E");
  expect(firstIssuedVersion.version_number).toBe(1);
  expect(firstIssuedVersion.content_hash).toBe(firstContractAtIssue.document_hash);
  expect(firstIssuedVersion.content.template_version_id).toBe(templateVersionId);
  expect(firstIssuedVersion.content.template_version).toBe(1);
  expect(firstIssuedVersion.content.title).toBe("Contrato E2E");
  expect(firstIssuedVersion.content.body).toContain(firstContractAtIssue.contract_number);
  expect(firstIssuedVersion.content.body).toContain("Cliente lessor-a");
  expect(firstContractAtIssue.document_body).toBe(firstIssuedVersion.content.body);

  // Publishing v2 must not rewrite the already issued v1 contract or its immutable version.
  const templateVersionTwoId = assertOk(await platformAdmin.rpc("publish_rental_contract_template", {
    p_template_id: templateId,
    p_title: "Contrato E2E v2",
    p_body: "REVISAO 2 — {{contract_number}} | {{customer_name}} | {{vehicle}}.",
  }), "global administrator publishes system template v2");
  const firstContractAfterV2 = assertOk(await service.from("rental_contracts")
    .select("template_version_id,document_title,document_body,document_hash")
    .eq("id", first.contractId).single(), "re-read first contract after publishing v2");
  const firstIssuedVersionAfterV2 = assertOk(await service.from("rental_contract_versions")
    .select("version_number,content,content_hash")
    .eq("contract_id", first.contractId).single(), "re-read immutable v1 contract version");
  expect(firstContractAfterV2).toEqual({
    template_version_id: firstContractAtIssue.template_version_id,
    document_title: firstContractAtIssue.document_title,
    document_body: firstContractAtIssue.document_body,
    document_hash: firstContractAtIssue.document_hash,
  });
  expect(firstIssuedVersionAfterV2).toEqual(firstIssuedVersion);

  // A second tenant must be able to issue the new global revision independently.
  const second = await createScenario("lessor-b", templateVersionTwoId);
  const secondIssuedVersion = assertOk(await service.from("rental_contract_versions")
    .select("version_number,content,content_hash")
    .eq("contract_id", second.contractId).single(), "read second tenant issued v2 contract");
  const secondContract = assertOk(await service.from("rental_contracts")
    .select("template_version_id,document_title,document_body,document_hash")
    .eq("id", second.contractId).single(), "read second tenant contract snapshot");
  expect(secondContract.template_version_id).toBe(templateVersionTwoId);
  expect(secondContract.document_title).toBe("Contrato E2E v2");
  expect(secondIssuedVersion.version_number).toBe(1);
  expect(secondIssuedVersion.content.template_version_id).toBe(templateVersionTwoId);
  expect(secondIssuedVersion.content.template_version).toBe(2);
  expect(secondIssuedVersion.content.title).toBe("Contrato E2E v2");
  expect(secondIssuedVersion.content.body).toContain("REVISAO 2");
  expect(secondContract.document_body).toBe(secondIssuedVersion.content.body);
  expect(secondContract.document_hash).toBe(secondIssuedVersion.content_hash);

  // Negative tenant-isolation proof: seed a pre-M7 private legacy revision.
  // New private templates are correctly forbidden by the tenant-facing API.
  const privateTemplateVersionId = createLegacyPrivateTemplateVersion(first.businessId, first.userId);
  // Use a distinct future reservation: the v2 issuance scenario already
  // owns second.reservationId and the domain correctly permits one contract
  // per reservation only.
  const privateRejectionReservationId = assertOk(await second.client.rpc("create_reservation", {
    p_business_id: second.businessId,
    p_vehicle_id: second.vehicleId,
    p_customer_id: second.customerId,
    p_start_at: new Date(Date.now() + 10 * 86400000).toISOString(),
    p_end_at: new Date(Date.now() + 12 * 86400000).toISOString(),
    p_notes: "Reserva E2E exclusiva para rejeição de template privado",
  }), "tenant B creates isolated reservation for private-template rejection");
  const foreignDraftContractId = assertOk(await second.client.rpc("create_rental_contract", {
    p_business_id: second.businessId,
    p_reservation_id: privateRejectionReservationId,
  }), "tenant B creates draft contract for private-template rejection");
  // The issuance RPC only resolves global templates; a private legacy revision
  // is not an eligible system template and must be rejected without issuance.
  const foreignTemplateApiAttempt = await second.client.rpc("issue_rental_contract_from_template", {
    p_contract_id: foreignDraftContractId,
    p_template_version_id: privateTemplateVersionId,
  });
  expect(foreignTemplateApiAttempt.data).toBeNull();
  expect(foreignTemplateApiAttempt.error).not.toBeNull();
  expect(foreignTemplateApiAttempt.error?.code).toBe("P0002");
  expect(foreignTemplateApiAttempt.error?.message).toContain("Published RentFlow system template not found");
  // Exercise the database-level scope trigger independently of the RPC filter.
  const foreignTemplateScopeAttempt = await service.from("rental_contracts")
    .update({ template_version_id: privateTemplateVersionId })
    .eq("id", foreignDraftContractId)
    .select("id");
  expect(foreignTemplateScopeAttempt.data).toBeNull();
  expect(foreignTemplateScopeAttempt.error).not.toBeNull();
  expect(foreignTemplateScopeAttempt.error?.code).toBe("23514");
  expect(foreignTemplateScopeAttempt.error?.message).toContain("belongs to another business");
  const rejectedDraft = assertOk(await service.from("rental_contracts")
    .select("business_id,status,template_version_id,document_hash")
    .eq("id", foreignDraftContractId).single(), "independently read draft after foreign template rejection");
  expect(rejectedDraft.business_id).toBe(second.businessId);
  expect(rejectedDraft.template_version_id).toBeNull();
  expect(rejectedDraft.document_hash).toBeNull();
  const rejectedDraftVersions = assertOk(await service.from("rental_contract_versions")
    .select("id").eq("contract_id", foreignDraftContractId), "verify rejected issuance created no contract version");
  expect(rejectedDraftVersions).toHaveLength(0);

  const evidence: Record<string, unknown> = {
    schema: "rentflow.m3.customer-portal-persistence.v1",
    generated_at: new Date().toISOString(),
    environment: "isolated local Supabase CI",
    test_status: "running",
    records: {
      businesses: [first.businessId, second.businessId],
      reservation_id: first.reservationId,
      contract_id: first.contractId,
      inspection_id: first.inspectionId,
      charge_id: first.chargeId,
      customer_access_link_id: first.accessLinkId,
    },
    checks: {},
  };
  const checks = evidence.checks as Record<string, unknown>;

  try {
    checks.contract_template_issuance = {
      passed: true,
      first_tenant_template_version: 1,
      second_tenant_template_version: 2,
      first_contract_immutable_after_v2: true,
      global_template_shared_across_businesses: true,
      private_template_cross_business_rejected: true,
      private_template_api_rejection_sqlstate: foreignTemplateApiAttempt.error?.code ?? null,
      private_template_scope_guard_sqlstate: foreignTemplateScopeAttempt.error?.code ?? null,
      rejected_draft_remained_unissued: rejectedDraft.template_version_id === null && rejectedDraftVersions.length === 0,
      first_contract_hash: firstContractAtIssue.document_hash,
      second_contract_hash: secondContract.document_hash,
    };

    // Valid bearer link and its seven-day expiry are persisted as a token hash only.
    const linkRow = assertOk(await service.from("rental_customer_access_links")
      .select("id,token_hash,expires_at,revoked_at").eq("id", first.accessLinkId).single(), "read persisted access link");
    expect(linkRow.token_hash).toBe(sha(Buffer.from(first.accessToken)));
    expect(new Date(linkRow.expires_at).getTime()).toBeGreaterThan(Date.now() + 6 * 86400000);
    expect(new Date(linkRow.expires_at).getTime()).toBeLessThanOrEqual(Date.now() + 7 * 86400000 + 5000);
    checks.access_link = { passed: true, token_hash_matches: true, expiry_days: 7, raw_token_exposed: false };

    // Open the real public bearer-link page: all displayed data is loaded from local Supabase.
    await page.goto("/rental/" + first.accessToken);
    await expect(page.getByRole("heading", { name: "Contrato E2E" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Entrega e devolução" })).toBeVisible();
    await expect(page.getByText(/45[\s\u00a0]?000 km/)).toBeVisible();
    await expect(page.getByText("Renda E2E persistente")).toBeVisible();
    checks.portal = { passed: true, real_browser_page: true, contract_id: first.contractId, inspection_id: first.inspectionId };
    await page.screenshot({ path: "test-results/m3-tenant-portal-desktop.png", fullPage: true });
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto("/rental/" + first.accessToken);
    await expect(mobilePage.getByRole("heading", { name: "Contrato E2E" })).toBeVisible();
    await mobilePage.screenshot({ path: "test-results/m3-tenant-portal-mobile.png", fullPage: true });
    await mobileContext.close();

    // Submit the payment proof through the real browser form and production route implementation.
    const paymentReference = "RF-PERSIST-" + randomBytes(4).toString("hex");
    await page.getByLabel("Canal utilizado").selectOption(first.paymentChannelId);
    await page.getByLabel("Valor transferido").fill("2000");
    await page.getByLabel("Referência bancária").fill(paymentReference);
    await page.getByLabel("Comprovativo (PDF, JPEG ou PNG)").setInputFiles({
      name: "payment-proof.pdf", mimeType: "application/pdf", buffer: pdf,
    });
    await page.getByRole("button", { name: "Submeter comprovativo" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Comprovativo submetido" })).toBeVisible();

    const paymentRows = assertOk(await service.from("rental_payment_transactions")
      .select("id,status,amount,charge_id").eq("charge_id", first.chargeId).order("created_at", { ascending: false }).limit(1).single(), "independent payment read");
    expect(paymentRows.status).toBe("proof_submitted");
    expect(Number(paymentRows.amount)).toBe(2000);
    expect(paymentRows.charge_id).toBe(first.chargeId);
    const proofRow = assertOk(await service.from("rental_payment_proofs")
      .select("storage_bucket,storage_path,sha256,file_size_bytes").eq("payment_transaction_id", paymentRows.id).single(), "independent proof metadata read");
    expect(proofRow.storage_bucket).toBe("rentflow-payment-proofs");
    expect(proofRow.sha256).toBe(sha(pdf));
    const storedProof = assertOk(await service.storage.from("rentflow-payment-proofs").download(proofRow.storage_path), "download stored payment proof");
    expect(Buffer.from(await storedProof.arrayBuffer()).equals(pdf)).toBe(true);
    checks.payment_proof = { passed: true, payment_id: paymentRows.id, bucket: proofRow.storage_bucket, sha256: proofRow.sha256, bytes_verified_after_download: true };

    // Upload inspection evidence through the real browser form and private Storage route.
    await page.getByLabel("Adicionar fotografia à inspecção").setInputFiles({
      name: "inspection.png", mimeType: "image/png", buffer: png,
    });
    await page.getByLabel("Legenda (opcional)").fill("Fotografia real da porta traseira");
    await page.getByRole("button", { name: "Enviar fotografia" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Fotografia adicionada" })).toBeVisible();
    await expect(page.getByText("1 evidência(s) associada(s)")).toBeVisible();

    const evidenceRow = assertOk(await service.from("rental_inspection_evidence")
      .select("id,storage_bucket,storage_path,sha256,caption,customer_access_link_id,uploaded_by")
      .eq("inspection_id", first.inspectionId).eq("caption", "Fotografia real da porta traseira").single(), "independent evidence metadata read");
    expect(evidenceRow.storage_bucket).toBe("rentflow-vehicle-documents");
    expect(evidenceRow.sha256).toBe(sha(png));
    expect(evidenceRow.caption).toBe("Fotografia real da porta traseira");
    expect(evidenceRow.customer_access_link_id).toBe(first.accessLinkId);
    expect(evidenceRow.uploaded_by).toBeNull();
    const storedEvidence = assertOk(await service.storage.from("rentflow-vehicle-documents").download(evidenceRow.storage_path), "download stored inspection evidence");
    expect(Buffer.from(await storedEvidence.arrayBuffer()).equals(png)).toBe(true);
    checks.inspection_photo = { passed: true, evidence_id: evidenceRow.id, bucket: evidenceRow.storage_bucket, sha256: evidenceRow.sha256, bytes_verified_after_download: true };

    // Tenant requests the inspection review through the real portal UI.
    await page.getByLabel("Discorda deste registo? Indique os pontos a rever").fill("Peço revisão do risco na porta traseira.");
    await page.getByRole("button", { name: "Pedir revisão" }).click();
    await expect(page.getByRole("status").filter({ hasText: "48 horas" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Histórico de revisões" })).toBeVisible();
    const inspectionBeforeResolution = assertOk(await service.from("rental_vehicle_inspections")
      .select("status,odometer_km,fuel_percent,checklist,notes,review_requested_at,review_deadline")
      .eq("id", first.inspectionId).single(), "read inspection before lessor resolution");
    expect(inspectionBeforeResolution.status).toBe("review_requested");
    expect(new Date(inspectionBeforeResolution.review_deadline).getTime() -
      new Date(inspectionBeforeResolution.review_requested_at).getTime()).toBe(48 * 3600000);

    const review = assertOk(await service.from("rental_inspection_reviews")
      .select("id,status,reason,requested_at,deadline_at").eq("inspection_id", first.inspectionId).single(), "read review record");
    expect(review.status).toBe("open");
    expect(review.reason).toBe("Peço revisão do risco na porta traseira.");
    checks.review_request = { passed: true, review_id: review.id, status: review.status, enforced_deadline_hours: 48 };

    // The lessor signs in through the real Web login and resolves the review in Contract Operations.
    const lessorContext = await browser.newContext();
    const lessorPage = await lessorContext.newPage();
    await lessorPage.goto("/login");
    await lessorPage.getByLabel("Email").fill(first.email);
    await lessorPage.getByLabel("Palavra-passe").fill(first.password);
    await lessorPage.getByRole("button", { name: "Entrar" }).click();
    await expect(lessorPage).toHaveURL(/\/app/);
    // New users have no active-business cookie yet. Wait for the workspace selector
    // to establish it, then navigate through the actual business navigation.
    await expect(lessorPage.getByText("WORKSPACE ACTIVO", { exact: true })).toBeVisible();
    const contractsLink = lessorPage.getByRole("link", { name: "Contratos" });
    await expect(contractsLink).toBeVisible();
    await contractsLink.click();
    await expect(lessorPage).toHaveURL(/\/app\/contracts/);
    await expect(lessorPage.getByText(/Pedido de revisão:/)).toBeVisible();
    await expect(lessorPage.locator("p").filter({ hasText: "Pedido de revisão:" }).filter({ hasText: "Peço revisão do risco na porta traseira." })).toBeVisible();
    await lessorPage.screenshot({ path: "test-results/m3-lessor-review-desktop.png", fullPage: true });
    await lessorPage.getByLabel("Quilometragem final (km)").fill("45002");
    await lessorPage.getByLabel("Combustível final (%)").fill("70");
    await lessorPage.getByLabel("Checklist final (JSON)").fill(JSON.stringify({ bodywork: false, tyres: true, lights: true }));
    await lessorPage.getByLabel("Observações finais").fill("Actualização após análise da fotografia.");
    await lessorPage.getByLabel("Fundamento/justificação da actualização").fill("Risco confirmado após revisão da fotografia.");
    await lessorPage.getByRole("button", { name: "Registar estado final" }).click();
    await expect(lessorPage.getByRole("status").filter({ hasText: "Revisão final registada como nova versão" })).toBeVisible();
    await lessorContext.close();

    // A fresh client independently re-reads all persisted records and history.
    const independent = createClient(baseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const inspectionAfter = assertOk(await independent.from("rental_vehicle_inspections")
      .select("status,odometer_km,fuel_percent,checklist,notes").eq("id", first.inspectionId).single(), "independent final inspection read");
    expect(inspectionAfter.status).toBe("finalized");
    expect(inspectionAfter.odometer_km).toBe(45000);
    expect(inspectionAfter.fuel_percent).toBe(75);
    expect(inspectionAfter.checklist).toEqual({ bodywork: true, tyres: true, lights: true });
    expect(inspectionAfter.notes).toBe("Registo original imutável do teste");

    const revisions = assertOk(await independent.from("rental_inspection_revisions")
      .select("revision_number,odometer_km,fuel_percent,checklist,revision_reason")
      .eq("inspection_id", first.inspectionId), "independent revision history read");
    expect(revisions).toHaveLength(1);
    expect(revisions[0].revision_number).toBe(1);
    expect(revisions[0].odometer_km).toBe(45002);
    const resolvedReview = assertOk(await independent.from("rental_inspection_reviews")
      .select("status,resolution,resolved_by").eq("id", review.id).single(), "independent resolved review read");
    expect(resolvedReview.status).toBe("resolved");
    expect(resolvedReview.resolved_by).toBe(first.userId);
    checks.lessor_resolution = { passed: true, status: resolvedReview.status, original_inspection_preserved: true, revision_count: revisions.length, revision_odometer_km: revisions[0].odometer_km };

    // The live page reflects the lessor's new revision while preserving the original inspection.
    await page.reload();
    await expect(page.getByText("Actualização final #1")).toBeVisible();
    await expect(page.getByText("Risco confirmado após revisão da fotografia.", { exact: true })).toBeVisible();

    const portalAfter = await api("/api/rental/" + first.accessToken);
    expect(portalAfter.status).toBe(200);
    const finalPortal = await portalAfter.json();
    expect(finalPortal.inspections[0].odometer_km).toBe(45000);
    expect(finalPortal.inspections[0].revisions).toHaveLength(1);
    expect(finalPortal.inspections[0].evidence).toHaveLength(1);
    const paymentsAfter = await api("/api/rental/" + first.accessToken + "/payments");
    expect(paymentsAfter.status).toBe(200);
    const finalPayments = await paymentsAfter.json();
    expect(finalPayments.charges[0].payments[0].status).toBe("proof_submitted");
    expect(finalPayments.charges[0].pending_amount).toBe(2000);
    checks.independent_persistence = { passed: true, real_browser_ui_journey: true, fresh_service_client_read: true, payment_and_evidence_metadata_verified: true, portal_and_payment_api_reflect_persisted_data: true };

    // Cross-business access: token A cannot read or mutate contract/inspection B.
    const crossReview = await api("/api/rental/" + first.accessToken, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inspection_id: second.inspectionId, reason: "Tentativa de acesso cruzado." }),
    });
    expect(crossReview.status).toBe(404);
    const crossEvidence = new FormData();
    crossEvidence.set("inspection_id", second.inspectionId);
    crossEvidence.set("caption", "cross-business");
    crossEvidence.set("file", new Blob([png], { type: "image/png" }), "cross.png");
    const crossEvidenceResponse = await api("/api/rental/" + first.accessToken + "/evidence", { method: "POST", body: crossEvidence });
    expect(crossEvidenceResponse.status).toBe(404);
    const crossPayment = new FormData();
    crossPayment.set("charge_id", second.chargeId);
    crossPayment.set("amount", "1000");
    crossPayment.set("reference", "CROSS-BUSINESS");
    crossPayment.set("payment_channel_id", first.paymentChannelId);
    crossPayment.set("file", new Blob([pdf], { type: "application/pdf" }), "cross.pdf");
    const crossPaymentResponse = await api("/api/rental/" + first.accessToken + "/payments", { method: "POST", body: crossPayment });
    expect(crossPaymentResponse.status).toBe(404);

    const isolatedRead = await second.client.from("rental_contracts").select("id").eq("id", first.contractId).maybeSingle();
    expect(isolatedRead.error).toBeNull();
    expect(isolatedRead.data).toBeNull();
    const forbiddenFinalize = await second.client.rpc("finalize_rental_inspection_review", {
      p_inspection_id: first.inspectionId, p_odometer: 1, p_fuel: 1,
      p_checklist: {}, p_notes: "Não autorizado", p_resolution: "Tentativa não autorizada.",
    });
    expect(forbiddenFinalize.error).not.toBeNull();
    checks.cross_business_isolation = { passed: true, cross_business_review_http: crossReview.status, cross_business_evidence_http: crossEvidenceResponse.status, cross_business_payment_http: crossPaymentResponse.status, foreign_contract_invisible: true, unauthorized_finalize_denied: true };

    // Expiry and revocation must both invalidate the bearer link at the API boundary.
    const expiredToken = token();
    const expiredLinkId = assertOk(await first.client.rpc("create_rental_customer_access_link", {
      p_contract_id: first.contractId, p_token_hash: sha(Buffer.from(expiredToken)),
      p_expires_at: new Date(Date.now() + 86400000).toISOString(),
    }), "create link for expiry test");
    assertOk(await service.from("rental_customer_access_links").update({ expires_at: new Date(Date.now() - 1000).toISOString() })
      .eq("id", expiredLinkId).select("id").single(), "expire test link");
    const expiredResponse = await api("/api/rental/" + expiredToken);
    expect(expiredResponse.status).toBe(404);

    assertOk(await first.client.rpc("revoke_rental_customer_access_links", { p_contract_id: first.contractId }), "revoke customer links");
    const revokedResponse = await api("/api/rental/" + first.accessToken);
    expect(revokedResponse.status).toBe(404);
    const revokedPayments = await api("/api/rental/" + first.accessToken + "/payments");
    expect(revokedPayments.status).toBe(404);
    const revokedEvidence = new FormData();
    revokedEvidence.set("inspection_id", first.inspectionId);
    revokedEvidence.set("caption", "after revoke");
    revokedEvidence.set("file", new Blob([png], { type: "image/png" }), "revoked.png");
    const revokedUpload = await api("/api/rental/" + first.accessToken + "/evidence", { method: "POST", body: revokedEvidence });
    expect(revokedUpload.status).toBe(404);

    const finalLink = assertOk(await independent.from("rental_customer_access_links")
      .select("revoked_at").eq("id", first.accessLinkId).single(), "independent revoked-link read");
    expect(finalLink.revoked_at).not.toBeNull();
    checks.expiry_and_revocation = { passed: true, expired_link_http: expiredResponse.status, revoked_link_http: revokedResponse.status, revoked_payment_http: revokedPayments.status, revoked_evidence_http: revokedUpload.status, revoked_at_persisted: true };
  } finally {
    evidence.test_status = testInfo.status ?? "unknown";
    evidence.completed_at = new Date().toISOString();
    await testInfo.attach("rentflow-m3-customer-portal-evidence.json", {
      body: Buffer.from(JSON.stringify(evidence, null, 2)),
      contentType: "application/json",
    });
    // The CI Supabase stack is isolated and disposable; clean test businesses and identities.
    await service.from("businesses").delete().in("id", [first.businessId, second.businessId]);
    await service.auth.admin.deleteUser(first.userId);
    await service.auth.admin.deleteUser(second.userId);
  }
});
