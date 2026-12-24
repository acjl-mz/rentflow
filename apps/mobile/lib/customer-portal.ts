const TOKEN_PATTERN = /^[A-Za-z0-9_-]{40,64}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function getRentFlowWebOrigin(value?: string | null): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function extractRentalAccessToken(value: string, configuredOrigin?: string, scheme = "rentflow-customer"): string | null {
  const input = value.trim();
  if (TOKEN_PATTERN.test(input)) return input;
  if (!input) return null;
  try {
    const url = new URL(input);
    if (url.username || url.password || url.search || url.hash) return null;
    if (url.protocol === `${scheme}:`) {
      const segments = url.pathname.split("/").filter(Boolean);
      const token = url.hostname === "rental" && segments.length === 1
        ? segments[0]
        : !url.hostname && segments.length === 2 && segments[0] === "rental"
          ? segments[1]
          : null;
      return token && TOKEN_PATTERN.test(token) ? token : null;
    }
    const expectedOrigin = getRentFlowWebOrigin(configuredOrigin);
    if (url.protocol !== "https:" || !expectedOrigin || url.origin !== expectedOrigin) return null;
    const match = url.pathname.match(/^\/rental\/([A-Za-z0-9_-]{40,64})\/?$/);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export function buildCustomerPortalEndpoint(origin: string, token: string): string {
  const safeOrigin = getRentFlowWebOrigin(origin);
  if (!safeOrigin || !TOKEN_PATTERN.test(token)) throw new Error("Origem ou código de acesso inválido.");
  return `${safeOrigin}/api/rental/${encodeURIComponent(token)}`;
}

export function buildCustomerEvidenceEndpoint(origin: string, token: string, evidenceId: string): string {
  if (!UUID_PATTERN.test(evidenceId)) throw new Error("Identificador de evidência inválido.");
  return `${buildCustomerPortalEndpoint(origin, token)}/evidence/${encodeURIComponent(evidenceId)}`;
}

export function buildCustomerEvidenceUploadEndpoint(origin: string, token: string): string {
  return `${buildCustomerPortalEndpoint(origin, token)}/evidence`;
}
