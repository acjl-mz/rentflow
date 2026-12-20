export type ProfileUpdate = { full_name?: string | null; phone?: string | null };

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; status: 400 | 422; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function parseProfileUpdate(body: unknown): ValidationResult<ProfileUpdate> {
  if (!isRecord(body)) return { ok: false, status: 400, error: "Pedido inválido." };

  const allowed = new Set(["full_name", "phone"]);
  if (Object.keys(body).some((key) => !allowed.has(key))) {
    return { ok: false, status: 422, error: "O pedido contém campos não permitidos." };
  }

  const update: ProfileUpdate = {};
  if ("full_name" in body) {
    if (typeof body.full_name !== "string" || body.full_name.trim().length < 2 || body.full_name.trim().length > 160) {
      return { ok: false, status: 422, error: "O nome deve conter entre 2 e 160 caracteres." };
    }
    update.full_name = body.full_name.trim();
  }

  if ("phone" in body) {
    if (body.phone !== null && (typeof body.phone !== "string" || body.phone.trim().length > 30)) {
      return { ok: false, status: 422, error: "Telefone inválido." };
    }
    update.phone = typeof body.phone === "string" ? body.phone.trim() || null : null;
  }

  if (Object.keys(update).length === 0) {
    return { ok: false, status: 422, error: "Nenhum campo para actualizar." };
  }
  return { ok: true, value: update };
}

export type CreateBusinessInput = { name: string; business_type: "individual_owner" | "rental_operator" };

export function parseCreateBusiness(body: unknown): ValidationResult<CreateBusinessInput> {
  if (!isRecord(body)) return { ok: false, status: 400, error: "Pedido inválido." };
  if (Object.keys(body).some((key) => key !== "name" && key !== "business_type")) {
    return { ok: false, status: 422, error: "O pedido contém campos não permitidos." };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 160) {
    return { ok: false, status: 422, error: "Nome deve conter entre 2 e 160 caracteres." };
  }
  if (body.business_type !== "individual_owner" && body.business_type !== "rental_operator") {
    return { ok: false, status: 422, error: "Tipo de negócio inválido." };
  }
  return { ok: true, value: { name, business_type: body.business_type } };
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
