import test from "node:test";
import assert from "node:assert/strict";
import { mergeVehicleInput, mergeCustomerInput } from "../lib/core/operational-validation.ts";

test("vehicle patch preserves omitted values and clears explicitly empty optional fields", () => {
  const current = {
    registration_number: "MZ-123-AB", make: "Toyota", model: "Corolla",
    manufacture_year: 2022, color: "Branco", transmission: "automatic",
    fuel_type: "petrol", seats: 5, daily_rate: 4500, status: "available", notes: "Frota principal"
  };
  assert.deepEqual(mergeVehicleInput(current, { model: "Yaris", color: "", notes: null }), {
    registration_number: "MZ-123-AB", make: "Toyota", model: "Yaris",
    manufacture_year: 2022, color: null, transmission: "automatic",
    fuel_type: "petrol", seats: 5, daily_rate: 4500, status: "available", notes: null
  });
  assert.equal(mergeVehicleInput(current, { daily_rate: -1 }), null);
  assert.equal(mergeVehicleInput(current, { business_id: "other-tenant" }), null);
});

test("customer patch preserves omitted values and clears explicit nullable fields", () => {
  const current = {
    full_name: "Ana Maria", phone: "258841234567", email: "ana@example.com",
    document_type: "BI", document_number: "123456789", notes: "Cliente recorrente"
  };
  assert.deepEqual(mergeCustomerInput(current, { phone: "", email: null, notes: "" }), {
    full_name: "Ana Maria", phone: null, email: null,
    document_type: "BI", document_number: "123456789", notes: null
  });
  assert.equal(mergeCustomerInput(current, { email: "invalid" }), null);
  assert.equal(mergeCustomerInput(current, { business_id: "other-tenant" }), null);
  assert.equal(mergeCustomerInput(current, { full_name: "" }), null);
});

import { buildVehiclePatch, buildCustomerPatch } from "../lib/core/operational-validation.ts";

test("vehicle patch updates only supplied columns after validating the merged record", () => {
  const current = {
    registration_number: "MZ-123-AB", make: "Toyota", model: "Corolla",
    manufacture_year: 2022, color: "Branco", transmission: "automatic",
    fuel_type: "petrol", seats: 5, daily_rate: 4500, status: "available", notes: "Frota principal"
  };
  assert.deepEqual(buildVehiclePatch(current, { model: "Yaris", color: "" }), {
    model: "Yaris", color: null
  });
  assert.equal(buildVehiclePatch(current, { daily_rate: -1 }), null);
  assert.equal(buildVehiclePatch(current, { business_id: "other" }), null);
});

test("customer patch updates only supplied columns and retains explicit nulls", () => {
  const current = {
    full_name: "Ana Maria", phone: "258841234567", email: "ana@example.com",
    document_type: "BI", document_number: "123456789", notes: "Cliente recorrente"
  };
  assert.deepEqual(buildCustomerPatch(current, { phone: "", email: null }), {
    phone: null, email: null
  });
  assert.equal(buildCustomerPatch(current, { email: "invalid" }), null);
  assert.equal(buildCustomerPatch(current, { business_id: "other" }), null);
});

test("vehicle and customer patches reject empty updates", () => {
  const vehicle = {
    registration_number: "MZ-123-AB", make: "Toyota", model: "Corolla",
    manufacture_year: 2022, color: null, transmission: "automatic",
    fuel_type: "petrol", seats: 5, daily_rate: 4500, status: "available", notes: null
  };
  const customer = { full_name: "Ana Maria", phone: null, email: null, document_type: null, document_number: null, notes: null };
  assert.equal(buildVehiclePatch(vehicle, {}), null);
  assert.equal(buildCustomerPatch(customer, {}), null);
});

test("reservation date parser rejects impossible dates and normalizes valid zoned timestamps", async () => {
  const { parseZonedDateTime } = await import("../lib/core/operational-validation.ts");
  assert.equal(parseZonedDateTime("2026-02-31T09:00:00+02:00"), null);
  assert.equal(parseZonedDateTime("2026-12-22T09:00:00+02:00"), "2026-12-22T07:00:00.000Z");
  assert.equal(parseZonedDateTime("2026-12-22T09:00:00"), null);
});
