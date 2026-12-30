import { expect, test } from "@playwright/test";

test("production navigation builder renders scoped business modules on desktop and mobile", async ({ page }) => {
  await page.goto("/e2e-navigation");
  await expect(page.getByTestId("e2e-navigation")).toBeVisible();

  const financialModules = ["Contabilidade", "Despesas", "Rentabilidade"];
  const cases = [
    ["owner", ["Workspace","Frota","Clientes","Reservas","Contratos","Financeiro",...financialModules,"Perfil"]],
    ["manager", ["Workspace","Frota","Clientes","Reservas","Contratos","Financeiro",...financialModules,"Perfil"]],
    ["finance", ["Workspace","Financeiro",...financialModules,"Perfil"]],
    ["operations", ["Workspace","Frota","Clientes","Reservas","Perfil"]],
    ["viewer", ["Workspace","Perfil"]],
    ["global-admin", ["Workspace","Administração","Perfil"]],
  ] as const;

  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const [role, labels] of cases) {
    const card = page.getByTestId(`role-${role}`);
    await expect(card).toBeVisible();
    for (const label of labels) await expect(card.getByRole("link", { name: label, exact: true })).toBeVisible();
    const forbidden = ["Financeiro","Frota","Clientes","Reservas","Contratos","Contabilidade","Despesas","Rentabilidade","Administração"].filter((label) => !labels.includes(label as never));
    for (const label of forbidden) await expect(card.getByRole("link", { name: label, exact: true })).toHaveCount(0);
    await expect(card.getByRole("navigation", { name: "Navegação principal" })).toBeVisible();
  }

  await page.screenshot({ path: "test-results/global-navigation-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  for (const [role, labels] of cases) {
    await page.goto(`/e2e-navigation?role=${role}`);
    const card = page.getByTestId(`role-${role}`);
    await expect(card).toBeVisible();
    const toggle = card.getByRole("button", { name: "Menu" });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    for (const label of labels) await expect(card.getByRole("link", { name: label, exact: true })).toBeVisible();
    if (role === "owner") await page.screenshot({ path: "test-results/global-navigation-mobile.png", fullPage: true });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  }
});
