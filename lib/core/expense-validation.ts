export const EXPENSE_CATEGORIES = ["fuel","maintenance","insurance","licensing","cleaning","tolls","parking","staff","other"] as const;
export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number];

export function isValidCalendarDate(value: string): boolean {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
 const parsed = new Date(value + "T00:00:00.000Z");
 return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
}

export type ExpenseFilters = {
 from?: string; to?: string; category?: string; vehicleId?: string; search?: string;
 limit: number; offset: number;
};

export function parseExpenseFilters(params: URLSearchParams):
 | { ok: true; value: ExpenseFilters }
 | { ok: false; error: string } {
 const from = params.get("from") ?? "";
 const to = params.get("to") ?? "";
 const category = params.get("category") ?? "";
 const vehicleId = params.get("vehicle_id") ?? "";
 const search = (params.get("q") ?? "").trim();
 const rawLimit = params.get("limit");
 const rawOffset = params.get("offset");
 const limit = rawLimit === null ? 100 : Number(rawLimit);
 const offset = rawOffset === null ? 0 : Number(rawOffset);
 if ((from && !isValidCalendarDate(from)) || (to && !isValidCalendarDate(to)) || (from && to && from > to)) {
  return { ok: false, error: "Período de consulta inválido." };
 }
 if (category && !EXPENSE_CATEGORIES.includes(category as ExpenseCategory)) return { ok: false, error: "Categoria de despesa inválida." };
 if (vehicleId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(vehicleId)) {
  return { ok: false, error: "Viatura inválida." };
 }
 if (!Number.isInteger(limit) || limit < 1 || limit > 200 || !Number.isInteger(offset) || offset < 0 || offset > 1000000) {
  return { ok: false, error: "Paginação inválida." };
 }
 if (search.length > 120) return { ok: false, error: "Pesquisa demasiado longa." };
 return { ok: true, value: { from: from || undefined, to: to || undefined, category: category || undefined, vehicleId: vehicleId || undefined, search: search || undefined, limit, offset } };
}

export function validateExpenseMutation(value: unknown, partial = false):
 | { ok: true; value: { vehicle_id: string | null; category: ExpenseCategory; description: string; amount: number; expense_date: string; reference: string | null } }
 | { ok: false; error: string } {
 if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, error: "Dados inválidos." };
 const input = value as Record<string, unknown>;
 const allowed = ["vehicle_id","category","description","amount","expense_date","reference"];
 if (Object.keys(input).some(key => !allowed.includes(key))) return { ok: false, error: "Existem campos não permitidos." };
 if (partial && allowed.some(key => !(key in input))) return { ok: false, error: "A actualização deve conter todos os campos da despesa." };
 const vehicle = input.vehicle_id ?? null;
 if (vehicle !== null && (typeof vehicle !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(vehicle))) return { ok: false, error: "Viatura inválida." };
 if (typeof input.category !== "string" || !EXPENSE_CATEGORIES.includes(input.category as ExpenseCategory)) return { ok: false, error: "Categoria de despesa inválida." };
 if (typeof input.description !== "string" || input.description.trim().length < 3 || input.description.trim().length > 500) return { ok: false, error: "Descrição inválida." };
 if (typeof input.amount !== "number" || !Number.isFinite(input.amount) || input.amount <= 0 || input.amount > 999999999999.99 || Math.abs(input.amount * 100 - Math.round(input.amount * 100)) > 1e-8) return { ok: false, error: "Valor inválido. Use um montante positivo até 999999999999,99 com até duas casas decimais." };
 if (typeof input.expense_date !== "string" || !isValidCalendarDate(input.expense_date)) return { ok: false, error: "Data da despesa inválida." };
 if (input.reference !== undefined && input.reference !== null && (typeof input.reference !== "string" || input.reference.trim().length > 120)) return { ok: false, error: "Referência inválida." };
 return { ok: true, value: { vehicle_id: vehicle as string | null, category: input.category as ExpenseCategory, description: input.description.trim(), amount: input.amount, expense_date: input.expense_date, reference: typeof input.reference === "string" && input.reference.trim() ? input.reference.trim() : null } };
}
