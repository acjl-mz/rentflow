import { getRentFlowWebOrigin } from "./customer-portal";

type BusinessApiOptions = {
  accessToken: string;
  businessId?: string;
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  formData?: FormData;
};

export async function businessApiRequest<T>(
  path: string,
  options: BusinessApiOptions,
): Promise<T> {
  const origin = getRentFlowWebOrigin(process.env.EXPO_PUBLIC_RENTFLOW_WEB_URL);
  if (!origin) throw new Error("A origem segura do RentFlow não está configurada.");
  if (!path.startsWith("/api/core/") || path.startsWith("//")) {
    throw new Error("Endpoint RentFlow inválido.");
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.formData ? {} : {}),
    Authorization: `Bearer ${options.accessToken}`,
    ...(options.businessId ? { "x-rentflow-business-id": options.businessId } : {}),
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${origin}${path}`, {
    method: options.method ?? "GET",
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    ...(options.formData ? { body: options.formData } : {}),
  });
  let payload: unknown;
  try { payload = await response.json(); }
  catch { throw new Error("O servidor RentFlow devolveu uma resposta inválida."); }
  if (!response.ok) {
    const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
      ? payload.error : "Não foi possível concluir a operação.";
    throw new Error(message);
  }
  return payload as T;
}
