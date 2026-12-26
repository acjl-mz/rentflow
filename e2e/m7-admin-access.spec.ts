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
