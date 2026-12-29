import { expect, test } from "@playwright/test";

async function signInAsGlobalAdmin(page: import("@playwright/test").Page) {
  const email = process.env.ADMIN_E2E_EMAIL;
  const password = process.env.ADMIN_E2E_PASSWORD;
  expect(email, "CI must seed an isolated local super-admin identity").toBeTruthy();
  expect(password, "CI must inject an ephemeral test password").toBeTruthy();

  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Palavra-passe").fill(password!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/app(?:$|\?)/);
}

test("global governance APIs reject anonymous access", async ({ request }) => {
  const paths = [
    "/api/core/admin/contract-templates",
    "/api/core/admin/platform-distribution-rules",
    "/api/core/admin/governance-audit",
    "/api/core/admin/documents",
    "/api/core/admin/contract-templates/00000000-0000-4000-8000-000000000001/publish",
  ];

  for (const path of paths) {
    const response = path.endsWith("/publish")
      ? await request.post(path, { data: { title: "Teste", body: "Conteúdo" } })
      : await request.get(path);
    expect(response.status(), path).toBe(401);
  }
});

test("authenticated regular users cannot access global governance APIs", async ({ page }) => {
  const email = process.env.NORMAL_E2E_EMAIL;
  const password = process.env.NORMAL_E2E_PASSWORD;
  expect(email, "CI must seed an isolated regular-user identity").toBeTruthy();
  expect(password, "CI must inject an ephemeral regular-user password").toBeTruthy();

  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Palavra-passe").fill(password!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/app(?:$|\?)/);

  const adminPage = await page.request.get("/app/admin", { maxRedirects: 0 });
  expect(adminPage.status()).toBe(307);
  expect(adminPage.headers().location).toContain("/app");

  const templateList = await page.request.get("/api/core/admin/contract-templates");
  expect(templateList.status()).toBe(403);

  const templateCreate = await page.request.post("/api/core/admin/contract-templates", {
    data: { name: "Tentativa não autorizada" },
  });
  expect(templateCreate.status()).toBe(403);

  const templatePublish = await page.request.post(
    "/api/core/admin/contract-templates/00000000-0000-4000-8000-000000000001/publish",
    { data: { title: "Tentativa não autorizada", body: "Sem autorização" } },
  );
  expect(templatePublish.status()).toBe(403);

  const ruleList = await page.request.get("/api/core/admin/platform-distribution-rules");
  expect(ruleList.status()).toBe(403);

  const auditList = await page.request.get("/api/core/admin/governance-audit");
  expect(auditList.status()).toBe(403);

  const documentList = await page.request.get("/api/core/admin/documents");
  expect(documentList.status()).toBe(403);
  const documentCreate = await page.request.post("/api/core/admin/documents");
  expect(documentCreate.status()).toBe(403);

  const ruleCreate = await page.request.post("/api/core/admin/platform-distribution-rules", {
    data: {
      currency_code: "USD",
      lessor_share_bps: 8000,
      platform_share_bps: 2000,
      valid_from: new Date(Date.now() - 60_000).toISOString(),
      valid_until: null,
    },
  });
  expect(ruleCreate.status()).toBe(403);
});

test("global admin can create and publish an official template and register a distribution policy", async ({ page }) => {
  await signInAsGlobalAdmin(page);

  const suffix = Date.now();
  const created = await page.request.post("/api/core/admin/contract-templates", {
    data: { name: `Modelo E2E ${suffix}`, description: "Modelo criado apenas no Supabase local de CI." },
  });
  expect(created.status()).toBe(201);
  const createdPayload = await created.json();
  expect(createdPayload.id).toMatch(/^[0-9a-f-]{36}$/i);

  const published = await page.request.post(
    `/api/core/admin/contract-templates/${createdPayload.id}/publish`,
    { data: { title: `Versão E2E ${suffix}`, body: "Texto de teste sem validade jurídica." } },
  );
  expect(published.status()).toBe(201);
  const publishedPayload = await published.json();
  expect(publishedPayload.version_id).toMatch(/^[0-9a-f-]{36}$/i);

  const templates = await page.request.get("/api/core/admin/contract-templates");
  expect(templates.status()).toBe(200);
  const templatePayload = await templates.json();
  expect(templatePayload.templates).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        id: createdPayload.id,
        status: "active",
        current_version: 1,
      }),
    ]),
  );

  const validFrom = new Date(Date.now() - 60_000).toISOString();
  const rule = await page.request.post("/api/core/admin/platform-distribution-rules", {
    data: {
      currency_code: "USD",
      lessor_share_bps: 8000,
      platform_share_bps: 2000,
      valid_from: validFrom,
      valid_until: null,
    },
  });
  expect(rule.status()).toBe(201);
  const rulePayload = await rule.json();
  expect(rulePayload.rule_id).toMatch(/^[0-9a-f-]{36}$/i);

  const rules = await page.request.get("/api/core/admin/platform-distribution-rules");
  expect(rules.status()).toBe(200);
  const ruleList = await rules.json();
  const persistedRule = ruleList.rules.find((item: { id: string }) => item.id === rulePayload.rule_id);
  expect(persistedRule).toMatchObject({
    id: rulePayload.rule_id,
    currency_code: "USD",
    lessor_share_bps: 8000,
    platform_share_bps: 2000,
    valid_until: null,
  });
  expect(new Date(persistedRule.valid_from).toISOString()).toBe(validFrom);

  const overlappingRule = await page.request.post("/api/core/admin/platform-distribution-rules", {
    data: {
      currency_code: "USD",
      lessor_share_bps: 7000,
      platform_share_bps: 3000,
      valid_from: new Date(Date.now() - 30_000).toISOString(),
      valid_until: null,
    },
  });
  expect(overlappingRule.status()).toBe(422);

  const afterRejectedOverlap = await page.request.get("/api/core/admin/platform-distribution-rules");
  expect(afterRejectedOverlap.status()).toBe(200);
  const afterRejectedPayload = await afterRejectedOverlap.json();
  expect(afterRejectedPayload.rules.filter((item: { currency_code: string }) => item.currency_code === "USD")).toHaveLength(1);
  expect(afterRejectedPayload.rules.find((item: { id: string }) => item.id === rulePayload.rule_id)).toMatchObject({
    lessor_share_bps: 8000,
    platform_share_bps: 2000,
  });
});

test("Super Admin manages MZN commission and official templates through the Web panel", async ({ page }) => {
  await signInAsGlobalAdmin(page);
  await page.goto("/app/admin");

  const audit = await page.request.get("/api/core/admin/governance-audit?limit=100");
  expect(audit.status()).toBe(200);
  expect((await audit.json()).entries).toEqual(expect.any(Array));

  await expect(page.getByRole("heading", { name: "Centro de administração" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Comissão da plataforma" })).toBeVisible();

  const suffix = Date.now();
  await expect(page.getByLabel("Parcela do locador (%)")).toHaveValue("80");
  await expect(page.getByLabel("Comissão RentFlow (%)")).toHaveValue("20");
  await page.getByLabel("Parcela do locador (%)").fill("80");
  await page.getByLabel("Comissão RentFlow (%)").fill("20");
  const effectiveDateInput = page.getByLabel("Válida desde");
  // The effective timestamp is prefilled on first render; assert the value is
  // a valid local datetime before overriding it with a deterministic future date.
  await expect(effectiveDateInput).toHaveValue(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  expect(Number.isNaN(new Date(await effectiveDateInput.inputValue()).getTime())).toBe(false);
  const chosenEffectiveDate = new Date(Date.now() + 60_000);
  const chosenLocalDate = new Date(chosenEffectiveDate.getTime() - chosenEffectiveDate.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  await effectiveDateInput.fill(chosenLocalDate);
  const mznValidFrom = new Date(await effectiveDateInput.inputValue()).toISOString();
  await page.getByRole("button", { name: "Publicar política global" }).click();
  await expect(page.getByRole("status")).toContainText("Política global registada.");
  await expect(page.getByRole("cell", { name: "20%" }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Comissão da plataforma" })).toBeVisible();
  const persistedMznResponse = await page.request.get("/api/core/admin/platform-distribution-rules");
  expect(persistedMznResponse.status()).toBe(200);
  const persistedMznRules = await persistedMznResponse.json();
  const persistedMznRule = persistedMznRules.rules.find((item: { currency_code: string; platform_share_bps: number }) =>
    item.currency_code === "MZN" && item.platform_share_bps === 2000
  );
  expect(persistedMznRule).toBeTruthy();
  expect(persistedMznRule.lessor_share_bps).toBe(8000);
  expect(new Date(persistedMznRule.valid_from).toISOString()).toBe(mznValidFrom);

  await page.getByLabel("Nome do modelo").fill(`Modelo visual E2E ${suffix}`);
  await page.getByRole("article").filter({ hasText: "BIBLIOTECA OFICIAL" }).getByLabel("Descrição").fill("Criado pelo painel Web em ambiente local de CI.");
  await page.getByRole("button", { name: "Criar modelo oficial" }).click();
  await expect(page.getByRole("status")).toContainText("Modelo oficial criado em rascunho.");

  await page.getByLabel("Título da versão").fill(`Versão visual E2E ${suffix}`);
  await page.getByLabel("Texto oficial aprovado").fill("Conteúdo de teste sem validade jurídica.");
  await page.getByRole("button", { name: "Publicar nova versão" }).click();
  await expect(page.getByRole("status")).toContainText("Versão oficial publicada.");
  await expect(page.getByText(`Modelo visual E2E ${suffix}`, { exact: true })).toBeVisible();
  await expect(page.getByText(`v1 · Versão visual E2E ${suffix}`)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Histórico de governação" })).toBeVisible();
  await expect(page.getByText("platform.rental_contract_template_versions.insert").last()).toBeVisible();
  await expect(page.getByText("platform.rental_contract_templates.insert").last()).toBeVisible();

  // Verify the private audit API exposes the actual before/after payloads,
  // not only the action labels shown in the administration table.
  const auditAfterChanges = await page.request.get("/api/core/admin/governance-audit?limit=200");
  expect(auditAfterChanges.status()).toBe(200);
  const auditEntries = (await auditAfterChanges.json()).entries as Array<{
    action: string; entity_id: string; before_data: Record<string, unknown> | null;
    after_data: Record<string, unknown>;
  }>;
  const policyAudit = auditEntries.find((entry) =>
    entry.action === "platform.distribution_rule.created" &&
    entry.entity_id === persistedMznRule.id
  );
  expect(policyAudit).toBeTruthy();
  expect(policyAudit!.before_data).toBeNull();
  expect(policyAudit!.after_data).toMatchObject({
    currency_code: "MZN",
    lessor_share_bps: 8000,
    platform_share_bps: 2000,
  });

  const templateAudit = auditEntries.find((entry) =>
    entry.action === "platform.rental_contract_template_versions.insert" &&
    entry.after_data.title === `Versão visual E2E ${suffix}`
  );
  expect(templateAudit).toBeTruthy();
  expect(templateAudit!.before_data).toBeNull();
  expect(templateAudit!.after_data).toMatchObject({
    title: `Versão visual E2E ${suffix}`,
    version_number: 1,
  });

  const publishedAuditRow = page.getByRole("row").filter({ hasText: "platform.rental_contract_template_versions.insert" }).last();
  await publishedAuditRow.getByText("Consultar alterações").click();
  await expect(publishedAuditRow.locator("details")).toContainText("version_number");
  await expect(publishedAuditRow.locator("details")).toContainText("title");
  await page.screenshot({ path: "test-results/m7-super-admin-panel.png", fullPage: true });
});

test("global governance APIs validate malformed input before database writes", async ({ page }) => {
  await signInAsGlobalAdmin(page);

  const invalidTemplate = await page.request.post("/api/core/admin/contract-templates", {
    data: { name: "x", unexpected: true },
  });
  expect(invalidTemplate.status()).toBe(422);

  const invalidRule = await page.request.post("/api/core/admin/platform-distribution-rules", {
    data: {
      currency_code: "MZN",
      lessor_share_bps: 7000,
      platform_share_bps: 2000,
      valid_from: new Date().toISOString(),
      valid_until: null,
    },
  });
  expect(invalidRule.status()).toBe(422);

  const invalidPeriod = await page.request.post("/api/core/admin/platform-distribution-rules", {
    data: {
      currency_code: "MZN",
      lessor_share_bps: 6000,
      platform_share_bps: 4000,
      valid_from: "2026-12-29T00:00:00.000Z",
      valid_until: "2026-12-28T00:00:00.000Z",
    },
  });
  expect(invalidPeriod.status()).toBe(422);

  const invalidPublish = await page.request.post(
    "/api/core/admin/contract-templates/not-a-uuid/publish",
    { data: { title: "Versão inválida", body: "Conteúdo" } },
  );
  expect(invalidPublish.status()).toBe(422);
});


test("Super Admin stores manual platform content and uploads/reads a private file through real local Supabase Storage", async ({ page }) => {
  await signInAsGlobalAdmin(page);
  await page.goto("/app/admin");

  const library = page.locator("article.workspace-card").filter({ hasText: "BIBLIOTECA DO SUPER ADMIN" });
  await expect(library.getByRole("heading", { name: "Documentos e conteúdos da plataforma" })).toBeVisible();

  const suffix = Date.now();
  const manualTitle = `Conteúdo manual M7 ${suffix}`;
  const manualContent = `Instrução operacional de teste ${suffix}. Este conteúdo é consultado manualmente e não requer avaliação automática.`;
  await library.getByLabel("Título").fill(manualTitle);
  await library.getByLabel("Categoria").selectOption("guide");
  await library.getByLabel("Descrição").fill("Conteúdo manual criado no ambiente local isolado de aceitação.");
  await library.getByLabel("Ou inserir conteúdo manual").fill(manualContent);
  await library.getByRole("button", { name: "Guardar na biblioteca" }).click();
  await expect(library.getByRole("status")).toContainText("Documento guardado na biblioteca.");

  const manualResponse = await page.request.get("/api/core/admin/documents");
  expect(manualResponse.status()).toBe(200);
  const manualPayload = await manualResponse.json();
  expect(manualPayload.documents).toEqual(expect.arrayContaining([
    expect.objectContaining({
      title: manualTitle,
      category: "guide",
      source_type: "manual",
      content_text: manualContent,
      storage_path: null,
    }),
  ]));

  const fileTitle = `Ficheiro privado M7 ${suffix}`;
  const fileContent = `RentFlow private Storage round-trip ${suffix}\nDocumento de teste; sem dados pessoais.\n`;
  await library.getByLabel("Título").fill(fileTitle);
  await library.getByLabel("Categoria").selectOption("policy");
  await library.getByLabel("Descrição").fill("Ficheiro carregado e lido no Storage privado local.");
  await library.getByLabel("Upload (PDF, Word, Excel, imagem ou TXT)").setInputFiles({
    name: `rentflow-m7-storage-${suffix}.txt`,
    mimeType: "text/plain",
    buffer: Buffer.from(fileContent, "utf8"),
  });
  await library.getByRole("button", { name: "Guardar na biblioteca" }).click();
  await expect(library.getByRole("status")).toContainText("Documento guardado na biblioteca.");

  const fileResponse = await page.request.get("/api/core/admin/documents");
  expect(fileResponse.status()).toBe(200);
  const filePayload = await fileResponse.json();
  const uploaded = filePayload.documents.find((document: {
    title: string; source_type: string; storage_path: string | null; download_url: string | null;
  }) => document.title === fileTitle);
  expect(uploaded).toMatchObject({ source_type: "upload" });
  expect(uploaded.storage_path).toMatch(/^global\\/[0-9a-f-]+\\//i);
  expect(uploaded.download_url).toBeTruthy();

  const downloaded = await page.request.get(uploaded.download_url);
  expect(downloaded.status()).toBe(200);
  expect(await downloaded.text()).toBe(fileContent);
});
