import { expect, test } from "@playwright/test";

test("global administration is inaccessible without an authenticated session", async ({ page, request }) => {
  await page.goto("/app/admin");
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  await expect(page.getByRole("button", { name: /entrar|iniciar sessão/i })).toBeVisible();

  const response = await request.get("/api/core/admin/me");
  expect(response.status()).toBe(401);
  await expect(response.json()).resolves.toMatchObject({
    error: "Autenticação necessária.",
  });
});

test("authenticated global admin can access the protected administration workspace", async ({ page }) => {
  const email = process.env.ADMIN_E2E_EMAIL;
  const password = process.env.ADMIN_E2E_PASSWORD;
  expect(email, "CI must seed an isolated local super-admin identity").toBeTruthy();
  expect(password, "CI must inject an ephemeral test password").toBeTruthy();

  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Palavra-passe").fill(password!);
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page).toHaveURL(/\/app(?:$|\?)/);
  await page.goto("/app/admin");
  await expect(page.getByRole("heading", { name: "Centro de administração" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Super administrador activo" })).toBeVisible();
  await expect(page.getByText(`Conta autenticada: ${email}`, { exact: true })).toBeVisible();

  const response = await page.request.get("/api/core/admin/me");
  expect(response.status()).toBe(200);
  await expect(response.json()).resolves.toMatchObject({ is_global_admin: true });
});
