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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function optionalText(value: unknown, maxLength: number): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return undefined;
  const normalized = value.trim();
  return normalized ? normalized.slice(0, maxLength) : null;
}

function optionalNumber(value: unknown): number | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "number" && typeof value !== "string") return undefined;
  if (typeof value === "string" && !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export type VehicleInput = {
  registration_number: string; make: string; model: string;
  manufacture_year: number | null; color: string | null;
  transmission: "manual" | "automatic" | "unknown";
  fuel_type: "petrol" | "diesel" | "hybrid" | "electric" | "unknown";
  seats: number | null; daily_rate: number | null;
  status: "available" | "rented" | "maintenance" | "inactive";
  notes: string | null;
};

export function parseVehicleInput(body: unknown): VehicleInput | null {
  const fields = ["registration_number","make","model","manufacture_year","color","transmission","fuel_type","seats","daily_rate","status","notes"];
  if (!isRecord(body) || Object.keys(body).some((key) => !fields.includes(key))) return null;
  const registration_number = typeof body.registration_number === "string" ? body.registration_number.trim().toUpperCase() : "";
  const make = typeof body.make === "string" ? body.make.trim() : "";
  const model = typeof body.model === "string" ? body.model.trim() : "";
  if (registration_number.length < 3 || registration_number.length > 20 || !make || make.length > 80 || !model || model.length > 80) return null;

  const manufacture_year = optionalNumber(body.manufacture_year);
  const seats = optionalNumber(body.seats);
  const daily_rate = optionalNumber(body.daily_rate);
  const color = optionalText(body.color, 50);
  const notes = optionalText(body.notes, 1000);
  if (manufacture_year === undefined || seats === undefined || daily_rate === undefined || color === undefined || notes === undefined) return null;
  if (manufacture_year !== null && (!Number.isInteger(manufacture_year) || manufacture_year < 1950 || manufacture_year > 2100)) return null;
  if (seats !== null && (!Number.isInteger(seats) || seats < 1 || seats > 100)) return null;
  if (daily_rate !== null && daily_rate < 0) return null;

  const transmission = body.transmission ?? "unknown";
  const fuel_type = body.fuel_type ?? "unknown";
  const status = body.status ?? "available";
  if (transmission !== "manual" && transmission !== "automatic" && transmission !== "unknown") return null;
  if (fuel_type !== "petrol" && fuel_type !== "diesel" && fuel_type !== "hybrid" && fuel_type !== "electric" && fuel_type !== "unknown") return null;
  if (status !== "available" && status !== "rented" && status !== "maintenance" && status !== "inactive") return null;
  return { registration_number, make, model, manufacture_year, color, transmission, fuel_type, seats, daily_rate, status, notes };
}

export type CustomerInput = {
  full_name: string; phone: string | null; email: string | null;
  document_type: string | null; document_number: string | null; notes: string | null;
};

export function parseCustomerInput(body: unknown): CustomerInput | null {
  const fields = ["full_name","phone","email","document_type","document_number","notes"];
  if (!isRecord(body) || Object.keys(body).some((key) => !fields.includes(key))) return null;
  const full_name = typeof body.full_name === "string" ? body.full_name.trim() : "";
  if (full_name.length < 2 || full_name.length > 160) return null;

  const phone = optionalText(body.phone, 40);
  const emailValue = optionalText(body.email, 254);
  const document_type = optionalText(body.document_type, 40);
  const document_number = optionalText(body.document_number, 80);
  const notes = optionalText(body.notes, 1000);
  if (phone === undefined || emailValue === undefined || document_type === undefined || document_number === undefined || notes === undefined) return null;
  const email = emailValue?.toLowerCase() ?? null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return { full_name, phone, email, document_type, document_number, notes };
}

const VEHICLE_FIELDS = ["registration_number","make","model","manufacture_year","color","transmission","fuel_type","seats","daily_rate","status","notes"] as const;
const CUSTOMER_FIELDS = ["full_name","phone","email","document_type","document_number","notes"] as const;

export function mergeVehicleInput(current: unknown, patch: unknown): VehicleInput | null {
  if (!isRecord(current) || !isRecord(patch) || Object.keys(patch).some((key) => !VEHICLE_FIELDS.includes(key as typeof VEHICLE_FIELDS[number]))) return null;
  const merged = Object.fromEntries(VEHICLE_FIELDS.map((key) => [key, patch[key] === undefined ? current[key] : patch[key]]));
  return parseVehicleInput(merged);
}

export function mergeCustomerInput(current: unknown, patch: unknown): CustomerInput | null {
  if (!isRecord(current) || !isRecord(patch) || Object.keys(patch).some((key) => !CUSTOMER_FIELDS.includes(key as typeof CUSTOMER_FIELDS[number]))) return null;
  const merged = Object.fromEntries(CUSTOMER_FIELDS.map((key) => [key, patch[key] === undefined ? current[key] : patch[key]]));
  return parseCustomerInput(merged);
}

export function buildVehiclePatch(current: unknown, patch: unknown): Partial<VehicleInput> | null {
  if (!isRecord(patch) || Object.keys(patch).length === 0) return null;
  const merged = mergeVehicleInput(current, patch);
  if (!merged) return null;
  return Object.fromEntries(Object.keys(patch).map((key) => [key, merged[key as keyof VehicleInput]])) as Partial<VehicleInput>;
}

export function buildCustomerPatch(current: unknown, patch: unknown): Partial<CustomerInput> | null {
  if (!isRecord(patch) || Object.keys(patch).length === 0) return null;
  const merged = mergeCustomerInput(current, patch);
  if (!merged) return null;
  return Object.fromEntries(Object.keys(patch).map((key) => [key, merged[key as keyof CustomerInput]])) as Partial<CustomerInput>;
}
