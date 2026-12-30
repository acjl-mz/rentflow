import test from "node:test";
import assert from "node:assert/strict";
import {
  buildMonthCalendar,
  formatLocalDateTimeInput,
  getActiveReservationsForDay,
  localDateKey,
  reservationOverlapsLocalDay,
} from "../lib/core/reservation-calendar.ts";

test("month calendar is a six-week grid starting on Monday", () => {
  const days = buildMonthCalendar(2026, 11);
  assert.equal(days.length, 42);
  assert.equal(days[0].key, "2026-11-30");
  assert.equal(days[0].inCurrentMonth, false);
  assert.equal(days[1].key, "2026-12-01");
  assert.equal(days[1].inCurrentMonth, true);
});

test("local date keys preserve the browser's local calendar date", () => {
  assert.equal(localDateKey(new Date(2026, 11, 21, 23, 30)), "2026-12-21");
});

test("reservation overlaps each occupied local day but not its exclusive end", () => {
  const reservation = {
    start_at: "2026-12-21T10:00:00+02:00",
    end_at: "2026-12-23T10:00:00+02:00",
    status: "confirmed",
  };
  assert.equal(reservationOverlapsLocalDay(reservation, "2026-12-21"), true);
  assert.equal(reservationOverlapsLocalDay(reservation, "2026-12-22"), true);
  assert.equal(reservationOverlapsLocalDay(reservation, "2026-12-23"), true);
  assert.equal(reservationOverlapsLocalDay(reservation, "2026-12-24"), false);
});

test("calendar occupancy excludes cancelled and completed reservations", () => {
  const rows = [
    { start_at: "2026-12-21T10:00:00+02:00", end_at: "2026-12-22T10:00:00+02:00", status: "pending" },
    { start_at: "2026-12-21T10:00:00+02:00", end_at: "2026-12-22T10:00:00+02:00", status: "cancelled" },
    { start_at: "2026-12-21T10:00:00+02:00", end_at: "2026-12-22T10:00:00+02:00", status: "completed" },
  ];
  assert.equal(getActiveReservationsForDay(rows, "2026-12-21").length, 1);
});

test("datetime-local values represent the same instant in the browser timezone", () => {
  const instant = "2026-12-21T10:30:00.000Z";
  const expected = new Date(new Date(instant).getTime() - new Date(instant).getTimezoneOffset() * 60_000)
    .toISOString().slice(0, 16);
  assert.equal(formatLocalDateTimeInput(instant), expected);
  assert.equal(formatLocalDateTimeInput("not-a-date"), "");
});

import { parseDateOnly, parseZonedDateTime } from "../lib/core/operational-validation.ts";

test("date-only validation rejects impossible calendar dates", () => {
  assert.equal(parseDateOnly("2028-02-29"), "2028-02-29");
  assert.equal(parseDateOnly("2027-02-29"), null);
  assert.equal(parseDateOnly("2026-04-31"), null);
  assert.equal(parseDateOnly("2026-4-01"), null);
});

test("zoned date-time validation requires an explicit valid timezone", () => {
  assert.equal(parseZonedDateTime("2026-12-21T12:30:00+02:00"), "2026-12-21T10:30:00.000Z");
  assert.equal(parseZonedDateTime("2026-12-21T10:30:00Z"), "2026-12-21T10:30:00.000Z");
  assert.equal(parseZonedDateTime("2026-12-21T10:30"), null);
  assert.equal(parseZonedDateTime("2026-02-30T10:30:00Z"), null);
  assert.equal(parseZonedDateTime("2026-12-21T25:30:00Z"), null);
  assert.equal(parseZonedDateTime("2026-12-21T10:30:00+15:00"), null);
});
