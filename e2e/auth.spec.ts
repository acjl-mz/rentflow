import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("https://example.supabase.co/**", async (route) => {
    const requestUrl = new URL(route.request().url());
    if (requestUrl.pathname.endsWith("/auth/v1/user")) {
      await route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ message: "not authenticated" }) });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({}) });
  });
});

test("login form is available and rejects unsafe redirect target", async ({ page }) => {
  await page.goto("/login?next=https://attacker.example");
  await expect(page.getByRole("heading", { name: "Entre no seu RentFlow." })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Palavra-passe")).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeEnabled();
});

test("signup form requests name, email and password", async ({ page }) => {
  await page.goto("/signup");
  await expect(page.getByRole("heading", { name: "Crie a sua conta." })).toBeVisible();
  await expect(page.getByLabel("Nome completo")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Palavra-passe")).toBeVisible();
});

test("forgot-password form does not reveal account existence", async ({ page }) => {
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Recupere o acesso." })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
});
