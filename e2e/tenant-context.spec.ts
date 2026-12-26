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

import { randomUUID } from "node:crypto";

test("real Supabase sessions cannot read another tenant's operational data", async ({ request }) => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  expect(supabaseUrl).toContain("127.0.0.1");
  expect(publishableKey).toBeTruthy();

  const createSession = async (label: string) => {
    const email = `rentflow-e2e-${label}-${randomUUID()}@example.test`;
    const password = `E2eOnly-${randomUUID()}-Aa9!`;
    const response = await request.post(`${supabaseUrl}/auth/v1/signup`, {
      headers: { apikey: publishableKey, "Content-Type": "application/json" },
      data: { email, password, data: { full_name: `E2E ${label}` } },
    });
    expect(response.ok(), await response.text()).toBeTruthy();
    const payload = await response.json();
    let accessToken = payload.access_token as string | undefined;
    if (!accessToken) {
      const login = await request.post(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
        headers: { apikey: publishableKey, "Content-Type": "application/json" },
        data: { email, password },
      });
      expect(login.ok(), await login.text()).toBeTruthy();
      accessToken = (await login.json()).access_token;
    }
    expect(accessToken).toBeTruthy();
    return accessToken!;
  };

  const ownerToken = await createSession("owner");
  const otherToken = await createSession("other");

  const created = await request.post("/api/core/businesses", {
    headers: { authorization: `Bearer ${ownerToken}` },
    data: { name: `E2E Tenant ${randomUUID().slice(0, 8)}`, business_type: "rental_operator" },
  });
  expect(created.status(), await created.text()).toBe(201);
  const { business_id: businessId } = await created.json();
  expect(businessId).toMatch(/^[0-9a-f-]{36}$/i);

  const ownerHeaders = {
    authorization: `Bearer ${ownerToken}`,
    "x-rentflow-business-id": businessId,
  };
  const vehicleCreated = await request.post("/api/core/vehicles", {
    headers: ownerHeaders,
    data: {
      registration_number: `E2E-${randomUUID().slice(0, 8)}`,
      make: "Toyota",
      model: "Corolla",
      manufacture_year: 2022,
      transmission: "automatic",
      fuel_type: "petrol",
      seats: 5,
      daily_rate: 2500,
      status: "available",
    },
  });
  expect(vehicleCreated.status(), await vehicleCreated.text()).toBe(201);
  const { vehicle } = await vehicleCreated.json();
  expect(vehicle.business_id).toBe(businessId);

  const ownerFleet = await request.get("/api/core/vehicles", { headers: ownerHeaders });
  expect(ownerFleet.status(), await ownerFleet.text()).toBe(200);
  expect(await ownerFleet.json()).toMatchObject({
    vehicles: [expect.objectContaining({ id: vehicle.id, business_id: businessId })],
  });

  const otherFleet = await request.get("/api/core/vehicles", {
    headers: {
      authorization: `Bearer ${otherToken}`,
      "x-rentflow-business-id": businessId,
    },
  });
  expect(otherFleet.status(), await otherFleet.text()).toBe(401);

  const noTenant = await request.get("/api/core/vehicles", {
    headers: { authorization: `Bearer ${ownerToken}` },
  });
  expect(noTenant.status()).toBe(409);
});
