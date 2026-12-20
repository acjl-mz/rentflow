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

test("login submits credentials and displays the mapped authentication error", async ({ page }) => {
  let submitted = false;
  await page.route("https://example.supabase.co/auth/v1/token**", async (route) => {
    submitted = true;
    await route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({ message: "Invalid login credentials" }),
    });
  });

  await page.goto("/login?next=https://attacker.example");
  await page.getByLabel("Email").fill("client@example.com");
  await page.getByLabel("Palavra-passe").fill("incorrect-password");
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page.getByRole("alert")).toHaveText("Email ou palavra-passe incorrectos.");
  expect(submitted).toBe(true);
  await expect(page).toHaveURL(/next=https%3A%2F%2Fattacker\.example/);
});

test("signup submits details and maps duplicate-account errors", async ({ page }) => {
  let submitted = false;
  await page.route("https://example.supabase.co/auth/v1/signup", async (route) => {
    submitted = true;
    await route.fulfill({
      status: 422,
      contentType: "application/json",
      body: JSON.stringify({ message: "User already registered" }),
    });
  });

  await page.goto("/signup");
  await page.getByLabel("Nome completo").fill("Cliente de Teste");
  await page.getByLabel("Email").fill("client@example.com");
  await page.getByLabel("Palavra-passe").fill("StrongTestPass123!");
  await page.getByRole("button", { name: "Criar conta" }).click();

  await expect(page.getByRole("alert")).toHaveText("Este email já tem uma conta. Inicie sessão ou recupere a palavra-passe.");
  expect(submitted).toBe(true);
});

test("forgot-password submits request with a non-enumerating confirmation", async ({ page }) => {
  let submitted = false;
  await page.route("https://example.supabase.co/auth/v1/recover", async (route) => {
    submitted = true;
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });

  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("client@example.com");
  await page.getByRole("button", { name: "Enviar link" }).click();

  await expect(page.getByRole("status")).toHaveText("Se existir uma conta associada, receberá instruções de recuperação.");
  expect(submitted).toBe(true);
});
