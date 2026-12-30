import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseVehicleInput, buildVehiclePatch, parseZonedDateTime } from "../lib/core/operational-validation.ts";
import { canTransitionReservation } from "../lib/core/reservation-transition.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const validVehicle = {
  registration_number: "MXX-123-MP",
  make: "Toyota",
  model: "Corolla",
  manufacture_year: 2022,
  color: "Branco",
  transmission: "automatic",
  fuel_type: "petrol",
  seats: 5,
  daily_rate: 4500,
  status: "available",
  notes: null,
};

test("vehicle validation accepts a complete valid operational record", () => {
  assert.deepEqual(parseVehicleInput(validVehicle), validVehicle);
});

test("vehicle validation rejects negative tariffs, invalid seats and unknown states", () => {
  assert.equal(parseVehicleInput({ ...validVehicle, daily_rate: -1 }), null);
  assert.equal(parseVehicleInput({ ...validVehicle, seats: 0 }), null);
  assert.equal(parseVehicleInput({ ...validVehicle, status: "reserved" }), null);
});

test("partial vehicle updates preserve all omitted fields and validate the merged record", () => {
  assert.deepEqual(buildVehiclePatch(validVehicle, { daily_rate: 5200 }), { daily_rate: 5200 });
  assert.equal(buildVehiclePatch(validVehicle, { daily_rate: -10 }), null);
  assert.equal(buildVehiclePatch(validVehicle, {}), null);
});

test("reservation input requires a real timestamp with an explicit timezone", () => {
  assert.equal(parseZonedDateTime("2026-12-29T10:00:00+02:00"), "2026-12-29T08:00:00.000Z");
  assert.equal(parseZonedDateTime("2026-12-29T10:00"), null);
  assert.equal(parseZonedDateTime("2026-02-30T10:00:00Z"), null);
});

test("reservation lifecycle rejects reopening terminal states", () => {
  assert.equal(canTransitionReservation("pending", "confirmed"), true);
  assert.equal(canTransitionReservation("confirmed", "completed"), true);
  assert.equal(canTransitionReservation("cancelled", "confirmed"), false);
  assert.equal(canTransitionReservation("completed", "pending"), false);
});

test("reservation API maps overlap conflicts to HTTP 409 and delegates creation to the guarded RPC", () => {
  const route = read("../app/api/core/reservations/route.ts");
  const detailRoute = read("../app/api/core/reservations/[id]/route.ts");
  assert.match(route, /rpc\("create_reservation"/);
  assert.match(route, /rpc\("create_reservation"/);
  assert.match(route, /code\s*===\s*"23P01"\s*\?\s*"A viatura já tem uma reserva neste período\."/);
  assert.match(route, /code\s*===\s*"P0002"\s*\?\s*"A viatura não está disponível\."/);
  assert.match(route, /status:\s*code\s*===\s*"42501"\s*\?\s*403\s*:\s*code\s*===\s*"23P01"\s*\?\s*409/);
  assert.match(detailRoute, /rpc\("update_pending_reservation"/);
  assert.match(detailRoute, /code === "23P01" \|\| code === "40001" \? 409/);
});

test("database reservation function serializes vehicle reservations and snapshots tariff", () => {
  const migration = read("../supabase/migrations/20261221084710_rentflow_reservations_availability_core.sql");
  assert.match(migration, /pg_advisory_xact_lock/);
  assert.match(migration, /r\.start_at\s*<\s*p_end_at/);
  assert.match(migration, /r\.end_at\s*>\s*p_start_at/);
  assert.match(migration, /daily_rate_snapshot/);
  assert.match(migration, /total_amount/);
});

test("vehicle status guard and API agree on reservation conflict codes", () => {
  const migration = read("../supabase/migrations/20261229204713_m2_guard_all_vehicle_status_changes.sql");
  const route = read("../app/api/core/vehicles/route.ts");
  assert.match(migration, /new\.status is distinct from old\.status/);
  assert.match(migration, /r\.status in \('pending', 'confirmed'\)/);
  assert.match(route, /updateError\.code === "23514" \|\| updateError\.code === "23P01"/);
});
