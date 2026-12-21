import test from "node:test";
import assert from "node:assert/strict";
import { canTransitionReservation } from "../lib/core/reservation-transition.ts";

test("reservation transitions allow only the defined forward actions", () => {
  assert.equal(canTransitionReservation("pending", "confirmed"), true);
  assert.equal(canTransitionReservation("pending", "cancelled"), true);
  assert.equal(canTransitionReservation("confirmed", "completed"), true);
  assert.equal(canTransitionReservation("confirmed", "cancelled"), true);
});

test("reservation transitions reject reopening, skipping and unknown states", () => {
  assert.equal(canTransitionReservation("cancelled", "confirmed"), false);
  assert.equal(canTransitionReservation("completed", "cancelled"), false);
  assert.equal(canTransitionReservation("pending", "completed"), false);
  assert.equal(canTransitionReservation("confirmed", "pending"), false);
  assert.equal(canTransitionReservation("unknown", "confirmed"), false);
  assert.equal(canTransitionReservation(null, "confirmed"), false);
});
