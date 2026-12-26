import { createHash } from "node:crypto";
import { test as base, expect, type Page, type TestInfo } from "@playwright/test";

type Vehicle = { id: string; registration_number: string; make: string; model: string; manufacture_year: number | null; color: string | null; transmission: string; fuel_type: string; seats: number | null; daily_rate: number | null; status: string; notes: string | null };
type Customer = { id: string; full_name: string; phone: string | null; email: string | null; document_type: string | null; document_number: string | null; notes: string | null };
type Reservation = { id: string; vehicle_id: string; customer_id: string | null; start_at: string; end_at: string; status: string; daily_rate_snapshot: number; billable_days: number; total_amount: number; currency_code: string; notes: string | null; vehicles: { registration_number: string; make: string; model: string } | null; customers: { full_name: string } | null };
type DependencyCall = { adapter: "email" | "storage" | "payments"; payload: unknown };
type RuntimeState = { vehicles: Vehicle[]; customers: Customer[]; reservations: Reservation[]; dependencyCalls: DependencyCall[] };
type RentFlowFixture = { state: RuntimeState; reset: () => void; runId: string };

function deterministicUuid(seed: string): string {
  const hash = createHash("sha256").update(seed).digest("hex");
  const variant = (8 + (Number.parseInt(hash[16], 16) % 4)).toString(16);
  return hash.slice(0, 8) + "-" + hash.slice(8, 12) + "-4" + hash.slice(13, 16) + "-" + variant + hash.slice(17, 20) + "-" + hash.slice(20, 32);
}
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function text(value: unknown): string { return typeof value === "string" ? value : ""; }
function nullableText(value: unknown): string | null { return text(value).trim() || null; }

async function installRuntime(page: Page, info: TestInfo, state: RuntimeState) {
  const id = (kind: string, sequence = 0) => deterministicUuid("rentflow:" + info.testId + ":" + info.parallelIndex + ":" + kind + ":" + sequence);
  await page.route("**/api/core/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const path = url.pathname;
    if (path === "/api/core/vehicles") {
      if (method === "GET") return route.fulfill({ json: { vehicles: state.vehicles, permissions: { canManageFleet: true, canDeleteFleet: true } } });
      if (method === "POST") {
        const body = record(request.postDataJSON());
        if (state.vehicles.some((item) => item.registration_number === text(body.registration_number))) return route.fulfill({ status: 409, json: { error: "Já existe uma viatura com essa matrícula neste negócio." } });
        const vehicle: Vehicle = { id: id("vehicle", state.vehicles.length), registration_number: text(body.registration_number), make: text(body.make), model: text(body.model), manufacture_year: body.manufacture_year ? Number(body.manufacture_year) : null, color: nullableText(body.color), transmission: text(body.transmission) || "unknown", fuel_type: text(body.fuel_type) || "unknown", seats: body.seats ? Number(body.seats) : null, daily_rate: body.daily_rate === "" || body.daily_rate == null ? null : Number(body.daily_rate), status: text(body.status) || "available", notes: nullableText(body.notes) };
        state.vehicles.push(vehicle);
        return route.fulfill({ status: 201, json: { vehicle } });
      }
      if (method === "PATCH") {
        const body = record(request.postDataJSON());
        const index = state.vehicles.findIndex((item) => item.id === text(body.id));
        if (index < 0) return route.fulfill({ status: 404, json: { error: "Viatura não encontrada." } });
        state.vehicles[index] = { ...state.vehicles[index], ...body } as Vehicle;
        return route.fulfill({ json: { vehicle: state.vehicles[index] } });
      }
      if (method === "DELETE") {
        const vehicleId = url.searchParams.get("id");
        if (state.reservations.some((item) => item.vehicle_id === vehicleId)) return route.fulfill({ status: 409, json: { error: "Não é possível remover uma viatura associada a reservas." } });
        state.vehicles = state.vehicles.filter((item) => item.id !== vehicleId);
        return route.fulfill({ json: { deleted: true } });
      }
    }
    if (path === "/api/core/customers") {
      if (method === "GET") return route.fulfill({ json: { customers: state.customers, permissions: { canManageCustomers: true, canDeleteCustomers: true } } });
      if (method === "POST") {
        const body = record(request.postDataJSON());
        const customer: Customer = { id: id("customer", state.customers.length), full_name: text(body.full_name), phone: nullableText(body.phone), email: nullableText(body.email), document_type: nullableText(body.document_type), document_number: nullableText(body.document_number), notes: nullableText(body.notes) };
        state.customers.push(customer);
        return route.fulfill({ status: 201, json: { customer } });
      }
      if (method === "PATCH") {
        const body = record(request.postDataJSON());
        const index = state.customers.findIndex((item) => item.id === text(body.id));
        if (index < 0) return route.fulfill({ status: 404, json: { error: "Cliente não encontrado." } });
        state.customers[index] = { ...state.customers[index], ...body } as Customer;
        return route.fulfill({ json: { customer: state.customers[index] } });
      }
      if (method === "DELETE") {
        const customerId = url.searchParams.get("id");
        if (state.reservations.some((item) => item.customer_id === customerId)) return route.fulfill({ status: 409, json: { error: "Não é possível remover um cliente associado a reservas." } });
        state.customers = state.customers.filter((item) => item.id !== customerId);
        return route.fulfill({ json: { deleted: true } });
      }
    }
    if (path === "/api/core/reservations" && method === "GET") return route.fulfill({ json: { reservations: state.reservations, permissions: { canManageReservations: true } } });
    if (path === "/api/core/reservations" && method === "POST") {
      const body = record(request.postDataJSON());
      const vehicle = state.vehicles.find((item) => item.id === text(body.vehicle_id));
      const customer = state.customers.find((item) => item.id === text(body.customer_id));
      const start = new Date(text(body.start_at));
      const end = new Date(text(body.end_at));
      if (!vehicle || !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) return route.fulfill({ status: 422, json: { error: "Dados da reserva inválidos." } });
      const overlaps = state.reservations.some((item) => item.vehicle_id === vehicle.id && ["pending", "confirmed"].includes(item.status) && end.getTime() > new Date(item.start_at).getTime() && start.getTime() < new Date(item.end_at).getTime());
      if (overlaps) return route.fulfill({ status: 409, json: { error: "A viatura já tem uma reserva neste período." } });
      const billableDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
      const reservation: Reservation = { id: id("reservation", state.reservations.length), vehicle_id: vehicle.id, customer_id: customer?.id ?? null, start_at: start.toISOString(), end_at: end.toISOString(), status: "pending", daily_rate_snapshot: vehicle.daily_rate ?? 0, billable_days: billableDays, total_amount: (vehicle.daily_rate ?? 0) * billableDays, currency_code: "MZN", notes: nullableText(body.notes), vehicles: { registration_number: vehicle.registration_number, make: vehicle.make, model: vehicle.model }, customers: customer ? { full_name: customer.full_name } : null };
      state.reservations.push(reservation);
      return route.fulfill({ status: 201, json: { reservation } });
    }
    if (path.startsWith("/api/core/reservations/") && method === "PATCH") {
      const reservationId = path.split("/").at(-1) ?? "";
      const reservation = state.reservations.find((item) => item.id === reservationId);
      if (!reservation) return route.fulfill({ status: 404, json: { error: "Reserva não encontrada." } });
      const next = text(record(request.postDataJSON()).status);
      const allowed: Record<string, string[]> = { pending: ["confirmed", "cancelled"], confirmed: ["completed", "cancelled"], cancelled: [], completed: [] };
      if (!allowed[reservation.status]?.includes(next)) return route.fulfill({ status: 409, json: { error: "Transição de estado não permitida." } });
      reservation.status = next;
      return route.fulfill({ json: { reservation } });
    }
    return route.fulfill({ status: 404, json: { error: "Endpoint não simulado." } });
  });
  await page.route("**/__e2e__/dependencies/**", async (route) => {
    const request = route.request();
    const adapter = new URL(request.url()).pathname.split("/").at(-1);
    if (request.method() !== "POST" || !["email", "storage", "payments"].includes(adapter ?? "")) return route.fulfill({ status: 404, json: { error: "Simulador não encontrado." } });
    const name = adapter as DependencyCall["adapter"];
    state.dependencyCalls.push({ adapter: name, payload: request.postDataJSON() });
    if (name === "email") return route.fulfill({ json: { accepted: true, provider: "mailpit-simulator", delivered: false } });
    if (name === "storage") return route.fulfill({ status: 201, json: { stored: true, provider: "memory-storage", objectPath: "e2e/" + id("object", state.dependencyCalls.length) } });
    return route.fulfill({ json: { accepted: true, provider: "payment-sandbox", realMoney: false, status: "pending" } });
  });
}

export const test = base.extend<{ rentflow: RentFlowFixture }>({
  rentflow: async ({ page }, applyFixture, testInfo) => {
    const state: RuntimeState = { vehicles: [], customers: [], reservations: [], dependencyCalls: [] };
    const runId = deterministicUuid("rentflow-run:" + testInfo.testId + ":" + testInfo.parallelIndex);
    const reset = () => { state.vehicles = []; state.customers = []; state.reservations = []; state.dependencyCalls = []; };
    await installRuntime(page, testInfo, state);
    try {
      await applyFixture({ state, reset, runId });
    } finally {
      reset();
    }
  },
});
export { expect };
