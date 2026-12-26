import { expect, test } from "@playwright/test";

const businessId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

test("active-business endpoint rejects unauthenticated reads, writes and cookie clearing", async ({ request }) => {
  const read = await request.get("/api/core/active-business");
  expect(read.status()).toBe(401);

  const select = await request.post("/api/core/active-business", {
    data: { business_id: businessId },
  });
  expect(select.status()).toBe(401);
  expect(select.headers()["set-cookie"] ?? "").not.toContain("rentflow_active_business");

  const clear = await request.delete("/api/core/active-business");
  expect(clear.status()).toBe(401);
});

test("native operational API rejects unauthenticated requests without exposing tenant data", async ({ request }) => {
  const response = await request.get("/api/core/vehicles");
  expect(response.status()).toBe(401);
  expect(await response.json()).toMatchObject({ error: "Autenticação necessária." });
});
