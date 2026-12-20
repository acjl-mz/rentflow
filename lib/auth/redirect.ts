const REDIRECT_BASE = "https://rentflow.invalid";

export function getSafeNextPath(candidate: string | null, fallback = "/app"): string {
  if (
    !candidate ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(candidate)
  ) return fallback;

  try {
    const target = new URL(candidate, REDIRECT_BASE);
    if (target.origin !== REDIRECT_BASE) return fallback;
    return target.pathname + target.search + target.hash;
  } catch {
    return fallback;
  }
}

export function getAuthCallbackUrl(next: string, browserOrigin: string): string {
  let origin = browserOrigin;
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredOrigin) {
    try {
      const configured = new URL(configuredOrigin);
      if ((configured.protocol === "https:" || configured.protocol === "http:") &&
          !configured.username && !configured.password) origin = configured.origin;
    } catch {
      // Invalid configuration falls back to the browser origin.
    }
  }
  const callback = new URL("/auth/callback", origin);
  callback.searchParams.set("next", getSafeNextPath(next));
  return callback.toString();
}
