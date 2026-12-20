import test from "node:test";
import assert from "node:assert/strict";
import { parseProfileUpdate, parseCreateBusiness, isUuid } from "../lib/core/request-validation.ts";

test("profile update accepts only editable fields and normalizes values", () => {
  assert.deepEqual(parseProfileUpdate({ full_name: "  Ana Maria ", phone: "  " }), {
    ok: true, value: { full_name: "Ana Maria", phone: null }
  });
});

test("profile update rejects empty, unknown and invalid fields", () => {
  assert.equal(parseProfileUpdate({}).ok, false);
  assert.equal(parseProfileUpdate({ email: "other@example.com" }).ok, false);
  assert.equal(parseProfileUpdate({ full_name: "A" }).ok, false);
  assert.equal(parseProfileUpdate({ phone: 123 }).ok, false);
  assert.equal(parseProfileUpdate(null).ok, false);
});

test("business creation validates name, type and unexpected properties", () => {
  assert.deepEqual(parseCreateBusiness({ name: "  Rent-a-car  ", business_type: "rental_operator" }), {
    ok: true, value: { name: "Rent-a-car", business_type: "rental_operator" }
  });
  assert.equal(parseCreateBusiness({ name: "X", business_type: "rental_operator" }).ok, false);
  assert.equal(parseCreateBusiness({ name: "Empresa", business_type: "unknown" }).ok, false);
  assert.equal(parseCreateBusiness({ name: "Empresa", business_type: "individual_owner", role: "owner" }).ok, false);
});

test("active business identifiers require a valid UUID", () => {
  assert.equal(isUuid("123e4567-e89b-12d3-a456-426614174000"), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(isUuid(["123e4567-e89b-12d3-a456-426614174000"]), false);
});
