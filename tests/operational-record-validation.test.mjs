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
