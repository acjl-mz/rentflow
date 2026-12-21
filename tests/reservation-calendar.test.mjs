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
