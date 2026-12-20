import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/auth/v1/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/auth/v1/user")) {
      await route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ message: "not authenticated" }) });
      return;
    }
    if (url.pathname.endsWith("/auth/v1/token")) {
      await route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ message: "Invalid login credentials" }) });
      return;
    }
    if (url.pathname.endsWith("/auth/v1/signup")) {
      await route.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ message: "User already registered" }) });
      return;
    }
    if (url.pathname.endsWith("/auth/v1/recover")) {
      await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });
});

test("login submits credentials and displays a mapped authentication error", async ({ page }) => {
  let submitted = false;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.endsWith("/auth/v1/token")) submitted = true;
  });

  await page.goto("/login?next=https://attacker.example");
  await page.getByLabel("Email").fill("client@example.com");
  await page.getByLabel("Palavra-passe").fill("incorrect-password");
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page.locator(".auth-error")).toHaveText("Email ou palavra-passe incorrectos.");
  expect(submitted).toBe(true);
});

test("signup submits details and does not reveal duplicate-account status", async ({ page }) => {
  let submitted = false;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.endsWith("/auth/v1/signup")) submitted = true;
  });

  await page.goto("/signup");
  await page.getByLabel("Nome completo").fill("Cliente de Teste");
  await page.getByLabel("Email").fill("client@example.com");
  await page.getByLabel("Palavra-passe").fill("StrongTestPass123!");
  await page.getByRole("button", { name: "Criar conta" }).click();

  await expect(page.locator(".auth-error")).toHaveText("Se este endereço puder ser utilizado, receberá instruções por email.");
  expect(submitted).toBe(true);
});

test("forgot-password submits request with a non-enumerating confirmation", async ({ page }) => {
  let submitted = false;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.endsWith("/auth/v1/recover")) submitted = true;
  });

  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("client@example.com");
  await page.getByRole("button", { name: "Enviar link" }).click();

  await expect(page.locator(".auth-success")).toHaveText("Se existir uma conta associada, receberá instruções de recuperação.");
  expect(submitted).toBe(true);
});
