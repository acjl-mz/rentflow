import { expect, test } from "@playwright/test";

test("role-aware workspace menus remain visible, scoped and usable on desktop and mobile", async ({ page }) => {
  await page.goto("/e2e-navigation");
  await expect(page.getByTestId("e2e-navigation")).toBeVisible();

  const cases = [
    ["owner", ["Workspace","Frota","Clientes","Reservas","Contratos","Financeiro","Perfil"]],
    ["manager", ["Workspace","Frota","Clientes","Reservas","Contratos","Financeiro","Perfil"]],
    ["finance", ["Workspace","Financeiro","Perfil"]],
    ["operations", ["Workspace","Frota","Clientes","Reservas","Perfil"]],
    ["viewer", ["Workspace","Perfil"]],
    ["global-admin", ["Workspace","Administração","Perfil"]],
  ] as const;

  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const [role, labels] of cases) {
    const card = page.getByTestId(`role-${role}`);
    await expect(card).toBeVisible();
    for (const label of labels) await expect(card.getByRole("link", { name: label })).toBeVisible();
    const forbidden = ["Financeiro","Frota","Clientes","Reservas","Contratos","Administração"].filter(label => !labels.includes(label as never));
    for (const label of forbidden) await expect(card.getByRole("link", { name: label })).toHaveCount(0);
    await expect(card.getByRole("navigation", { name: "Navegação principal" })).toBeVisible();
  }

  await page.screenshot({ path: "test-results/m4-navigation-desktop.png", fullPage: true });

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
    for (const label of labels) await expect(card.getByRole("link", { name: label })).toBeVisible();
    if (role === "owner") await page.screenshot({ path: "test-results/m4-navigation-mobile.png", fullPage: true });
    await card.getByRole("link", { name: labels[0] }).click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  }
});
