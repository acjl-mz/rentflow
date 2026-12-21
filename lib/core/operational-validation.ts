const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const ZONED_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/;

function validDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function parseDateOnly(value: string): string | null {
  const match = DATE_ONLY.exec(value);
  if (!match) return null;
  const [, year, month, day] = match;
  return validDate(Number(year), Number(month), Number(day)) ? value : null;
}

export function parseZonedDateTime(value: string): string | null {
  const match = ZONED_DATE_TIME.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute, second = "0", fraction = "", zone] = match;
  if (!validDate(Number(year), Number(month), Number(day))) return null;
  if (Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return null;
  if (zone !== "Z") {
    const offsetHour = Number(zone.slice(1, 3));
    const offsetMinute = Number(zone.slice(4, 6));
    if (offsetMinute > 59 || offsetHour > 14 || (offsetHour === 14 && offsetMinute !== 0)) return null;
  }
  const normalizedFraction = fraction ? "." + fraction.padEnd(3, "0") : "";
  const normalized = year + "-" + month + "-" + day + "T" + hour + ":" + minute + ":" + second.padStart(2, "0") + normalizedFraction + zone;
  const timestamp = Date.parse(normalized);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}
