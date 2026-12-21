import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/auth/v1/user", async (route) => {
    await route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ message: "not authenticated" }) });
  });
});

for (const route of ["/app", "/app/fleet", "/app/customers", "/app/reservations", "/app/admin"]) {
  test(`protects ${route} from unauthenticated access`, async ({ page }) => {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login(?:\?|$)/);
  });
}
