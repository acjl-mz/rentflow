import { expect, test } from "./support/fixtures";

test("executes the operational journey and protects reservation dependencies", async ({ page, rentflow }) => {
  await page.goto("/e2e-workspace");
  await expect(page.getByTestId("e2e-workspace")).toBeVisible();
  await page.getByLabel("Matrícula").fill("AAB-123-MP");
  await page.getByLabel("Marca").fill("Toyota");
  await page.getByLabel("Modelo").fill("Corolla");
  await page.getByLabel("Preço diário (MZN)").fill("4500");
  await page.getByRole("button", { name: "Guardar viatura" }).click();
  await expect(page.getByText("AAB-123-MP")).toBeVisible();

  await page.getByRole("button", { name: "Clientes" }).click();
  await page.getByLabel("Nome completo").fill("Cliente E2E");
  await page.getByRole("button", { name: "Guardar cliente" }).click();
  await expect(page.getByText("Cliente E2E")).toBeVisible();

  await page.getByRole("button", { name: "Reservas" }).click();
  await page.getByLabel("Viatura").selectOption(rentflow.state.vehicles[0]?.id ?? "");
  await page.getByLabel("Cliente").selectOption(rentflow.state.customers[0]?.id ?? "");
  await page.getByLabel("Início").fill("2026-12-22T09:00");
  await page.getByLabel("Fim").fill("2026-12-24T09:00");
  await page.getByRole("button", { name: "Criar reserva" }).click();
  await expect(page.getByText("pending")).toBeVisible();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.getByText("confirmed")).toBeVisible();
  await page.getByLabel(/2026-12-22, 1 reserva/).click();
  await expect(page.getByText("Reservas de 2026-12-22")).toBeVisible();

  await page.getByRole("button", { name: "Frota" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Remover" }).click();
  await expect(page.locator('p.workspace-error[role="alert"]'))
    .toHaveText("Não é possível remover uma viatura associada a reservas.");
  expect(rentflow.state.reservations).toHaveLength(1);
});

test("isolates dependency simulators and prevents real email, storage or payment activity", async ({ page, rentflow }) => {
  await page.goto("/e2e-workspace");
  const results = await page.evaluate(async () => {
    const adapters = ["email", "storage", "payments"] as const;
    return Promise.all(adapters.map(async (adapter) => {
      const response = await fetch("/__e2e__/dependencies/" + adapter, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correlationId: "workflow-001" }),
      });
      return { adapter, status: response.status, body: await response.json() };
    }));
  });
  expect(results.map((item) => item.adapter)).toEqual(["email", "storage", "payments"]);
  expect(results.every((item) => item.status === 200 || item.status === 201)).toBe(true);
  expect(results[2].body.realMoney).toBe(false);
  expect(rentflow.state.dependencyCalls.map((item) => item.adapter)).toEqual(["email", "storage", "payments"]);
  expect(rentflow.state.vehicles).toHaveLength(0);
  expect(rentflow.runId).toMatch(/^[0-9a-f-]{36}$/);
});

test("rejects overlapping reservations and invalid state transitions", async ({ page, rentflow }) => {
  await page.goto("/e2e-workspace");
  await page.getByLabel("Matrícula").fill("AAB-456-MP");
  await page.getByLabel("Marca").fill("Nissan");
  await page.getByLabel("Modelo").fill("Note");
  await page.getByLabel("Preço diário (MZN)").fill("3000");
  await page.getByRole("button", { name: "Guardar viatura" }).click();
  await page.getByRole("button", { name: "Clientes" }).click();
  await page.getByLabel("Nome completo").fill("Cliente de Conflito");
  await page.getByRole("button", { name: "Guardar cliente" }).click();

  await page.getByRole("button", { name: "Reservas" }).click();
  await page.getByLabel("Viatura").selectOption(rentflow.state.vehicles[0]?.id ?? "");
  await page.getByLabel("Cliente").selectOption(rentflow.state.customers[0]?.id ?? "");
  await page.getByLabel("Início").fill("2026-12-23T09:00");
  await page.getByLabel("Fim").fill("2026-12-25T09:00");
  await page.getByRole("button", { name: "Criar reserva" }).click();
  await expect(page.getByText("pending")).toBeVisible();

  await page.getByLabel("Início").fill("2026-12-24T09:00");
  await page.getByLabel("Fim").fill("2026-12-26T09:00");
  await page.getByRole("button", { name: "Criar reserva" }).click();
  await expect(page.locator('p.workspace-error[role="alert"]'))
    .toHaveText("A viatura já tem uma reserva neste período.");

  const reservationId = rentflow.state.reservations[0]?.id ?? "";
  const status = await page.evaluate(async (id) => fetch("/api/core/reservations/" + id, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "completed" }),
  }).then((response) => response.status), reservationId);
  expect(status).toBe(409);
});
