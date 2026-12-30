export type CalendarReservation = { start_at: string; end_at: string; status: string };

export type CalendarDay = {
  key: string;
  day: number;
  inCurrentMonth: boolean;
};

export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildMonthCalendar(year: number, month: number): CalendarDay[] {
  const first = new Date(year, month, 1);
  const mondayOffset = (first.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - mondayOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
    return {
      key: localDateKey(date),
      day: date.getDate(),
      inCurrentMonth: date.getMonth() === month && date.getFullYear() === year,
    };
  });
}

export function reservationOverlapsLocalDay(reservation: CalendarReservation, dateKey: string): boolean {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) return false;

  const dayStart = new Date(year, month - 1, day).getTime();
  const dayEnd = new Date(year, month - 1, day + 1).getTime();
  const start = new Date(reservation.start_at).getTime();
  const end = new Date(reservation.end_at).getTime();

  return Number.isFinite(start) && Number.isFinite(end) && start < dayEnd && end > dayStart;
}

export function getActiveReservationsForDay<T extends CalendarReservation>(reservations: T[], dateKey: string): T[] {
  return reservations.filter(
    (reservation) =>
      (reservation.status === "pending" || reservation.status === "confirmed") &&
      reservationOverlapsLocalDay(reservation, dateKey),
  );
}

/** Formats an instant for a datetime-local control in the browser's local timezone. */
export function formatLocalDateTimeInput(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
