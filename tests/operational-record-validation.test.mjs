import test from "node:test";
import assert from "node:assert/strict";
import { parseVehicleInput, parseCustomerInput } from "../lib/core/operational-validation.ts";

test("vehicle input normalizes identifiers and preserves nullable values", () => {
  assert.deepEqual(parseVehicleInput({
    registration_number: "  ab-123-cd ", make: " Toyota ", model: " Corolla ",
    manufacture_year: "", color: " ", seats: null, daily_rate: "2500",
    notes: "", transmission: "automatic", fuel_type: "petrol", status: "available"
  }), {
    registration_number: "AB-123-CD", make: "Toyota", model: "Corolla",
    manufacture_year: null, color: null, seats: null, daily_rate: 2500,
    notes: null, transmission: "automatic", fuel_type: "petrol", status: "available"
  });
});

test("vehicle input rejects invalid numeric and optional text types", () => {
  const valid = { registration_number: "ABC123", make: "Toyota", model: "Yaris" };
  assert.equal(parseVehicleInput({ ...valid, seats: true }), null);
  assert.equal(parseVehicleInput({ ...valid, daily_rate: "NaN" }), null);
  assert.equal(parseVehicleInput({ ...valid, manufacture_year: 1949 }), null);
  assert.equal(parseVehicleInput({ ...valid, color: 123 }), null);
  assert.equal(parseVehicleInput({ ...valid, status: "unknown" }), null);
  assert.equal(parseVehicleInput({ ...valid, unexpected: true }), null);
});

test("customer input clears optional fields and normalizes email", () => {
  assert.deepEqual(parseCustomerInput({
    full_name: "  Ana Maria ", phone: "", email: "  ANA@EXAMPLE.COM ",
    document_type: "BI", document_number: " ", notes: null
  }), {
    full_name: "Ana Maria", phone: null, email: "ana@example.com",
    document_type: "BI", document_number: null, notes: null
  });
});

test("customer input rejects malformed optional fields instead of silently clearing them", () => {
  const valid = { full_name: "Ana Maria" };
  assert.equal(parseCustomerInput({ ...valid, phone: 25884 }), null);
  assert.equal(parseCustomerInput({ ...valid, email: "not-an-email" }), null);
  assert.equal(parseCustomerInput({ ...valid, document_number: {} }), null);
  assert.equal(parseCustomerInput({ ...valid, full_name: "A" }), null);
  assert.equal(parseCustomerInput({ ...valid, role: "owner" }), null);
});
