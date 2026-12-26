import { expect, test } from "@playwright/test";

const businessA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const businessB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const userId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

async function mockAuthenticatedUser(page: import("@playwright/test").Page) {
  await page.route("**/auth/v1/user", async (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ id: userId, aud: "authenticated", role: "authenticated", email: "tenant-e2e@example.test" }),
  }));
}

test("active-business endpoint rejects unauthenticated access and malformed business identifiers", async ({ page }) => {
  await page.route("**/auth/v1/user", async (route) => route.fulfill({
    status: 401, contentType: "application/json", body: JSON.stringify({ message: "not authenticated" }),
  }));
  const unauthenticated = await page.request.post("/api/core/active-business", { data: { business_id: businessA } });
  expect(unauthenticated.status()).toBe(401);

  await mockAuthenticatedUser(page);
  const malformed = await page.request.post("/api/core/active-business", { data: { business_id: "not-a-uuid" } });
  expect(malformed.status()).toBe(422);
});

test("active-business only issues an httpOnly scoped cookie after active membership is verified", async ({ page }) => {
  await mockAuthenticatedUser(page);
  let requestedBusiness: string | null = null;
  let membershipStatus = "active";
  await page.route("**/rest/v1/business_memberships**", async (route) => {
    const url = new URL(route.request().url());
    requestedBusiness = url.searchParams.get("business_id")?.replace("eq.", "") ?? null;
    const user = url.searchParams.get("user_id")?.replace("eq.", "");
    const status = url.searchParams.get("status")?.replace("eq.", "");
    expect(user).toBe(userId);
    expect(status).toBe("active");
    if (membershipStatus !== "active" || requestedBusiness !== businessA) {
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    const selected = url.searchParams.get("select") ?? "";
    const membership = selected.includes("businesses(")
      ? { business_id: businessA, role: "owner", businesses: { id: businessA, name: "Empresa E2E A", business_type: "rental", currency_code: "MZN", timezone: "Africa/Maputo" } }
      : { business_id: businessA };
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([membership]) });
  });

  membershipStatus = "inactive";
  const denied = await page.request.post("/api/core/active-business", { data: { business_id: businessB } });
  expect(denied.status()).toBe(403);
  expect(denied.headers()["set-cookie"] ?? "").not.toContain("rentflow_active_business");

  membershipStatus = "active";
  const accepted = await page.request.post("/api/core/active-business", { data: { business_id: businessA } });
  expect(accepted.status()).toBe(200);
  expect(await accepted.json()).toMatchObject({ active_business_id: businessA });
  expect(requestedBusiness).toBe(businessA);
  const cookie = accepted.headers()["set-cookie"] ?? "";
  expect(cookie).toContain("rentflow_active_business");
  expect(cookie.toLowerCase()).toContain("httponly");
  expect(cookie.toLowerCase()).toContain("samesite=lax");

  const activeContext = await page.request.get("/api/core/active-business");
  expect(activeContext.status()).toBe(200);
  expect(await activeContext.json()).toMatchObject({
    active_business_id: businessA,
    business: { id: businessA, name: "Empresa E2E A", role: "owner" },
  });

  membershipStatus = "inactive";
  const revokedContext = await page.request.get("/api/core/active-business");
  expect(revokedContext.status()).toBe(200);
  expect(await revokedContext.json()).toMatchObject({ active_business_id: null, business: null });

  const cleared = await page.request.delete("/api/core/active-business");
  expect(cleared.status()).toBe(200);
  expect(cleared.headers()["set-cookie"]?.toLowerCase()).toContain("max-age=0");
});


test("native bearer API context requires an active membership and scopes operational queries to the selected business", async ({ page }) => {
  const token = "rentflow-mobile-e2e-token-000000000000000000000000000000000000000000";
  let membershipStatus = "active";
  let membershipBusiness = businessA;
  let vehicleBusinessFilter: string | null = null;

  await page.route("**/auth/v1/user", async (route) => {
    expect(route.request().headers().authorization).toBe(`Bearer ${token}`);
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: userId, aud: "authenticated", role: "authenticated", email: "mobile-e2e@example.test" }),
    });
  });

  await page.route("**/rest/v1/business_memberships**", async (route) => {
    const url = new URL(route.request().url());
    expect(url.searchParams.get("user_id")).toBe(`eq.${userId}`);
    expect(url.searchParams.get("status")).toBe("eq.active");
    const requestedBusiness = url.searchParams.get("business_id")?.replace("eq.", "");
    if (membershipStatus !== "active" || requestedBusiness !== membershipBusiness) {
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([{
        business_id: membershipBusiness,
        role: "owner",
        businesses: { id: membershipBusiness, name: "Empresa Móvel E2E", business_type: "rental", currency_code: "MZN", timezone: "Africa/Maputo" },
      }]),
    });
  });

  await page.route("**/rest/v1/vehicles**", async (route) => {
    const url = new URL(route.request().url());
    vehicleBusinessFilter = url.searchParams.get("business_id")?.replace("eq.", "") ?? null;
    return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });

  const noBusiness = await page.request.get("/api/core/vehicles", {
    headers: { authorization: `Bearer ${token}` },
  });
  expect(noBusiness.status()).toBe(409);

  const scoped = await page.request.get("/api/core/vehicles", {
    headers: {
      authorization: `Bearer ${token}`,
      "x-rentflow-business-id": businessA,
    },
  });
  expect(scoped.status()).toBe(200);
  expect(await scoped.json()).toMatchObject({ vehicles: [] });
  expect(vehicleBusinessFilter).toBe(businessA);

  const denied = await page.request.get("/api/core/vehicles", {
    headers: {
      authorization: `Bearer ${token}`,
      "x-rentflow-business-id": businessB,
    },
  });
  expect(denied.status()).toBe(401);
  expect(vehicleBusinessFilter).toBe(businessA);

  membershipStatus = "inactive";
  membershipBusiness = businessA;
  const revoked = await page.request.get("/api/core/vehicles", {
    headers: {
      authorization: `Bearer ${token}`,
      "x-rentflow-business-id": businessA,
    },
  });
  expect(revoked.status()).toBe(401);
  expect(vehicleBusinessFilter).toBe(businessA);
});
