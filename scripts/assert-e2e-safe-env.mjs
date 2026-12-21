const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url) {
  console.error("E2E blocked: NEXT_PUBLIC_SUPABASE_URL is required.");
  process.exit(1);
}
let parsed;
try { parsed = new URL(url); } catch {
  console.error("E2E blocked: NEXT_PUBLIC_SUPABASE_URL is invalid.");
  process.exit(1);
}
if (!["http:", "https:"].includes(parsed.protocol)) {
  console.error("E2E blocked: Supabase URL must use HTTP or HTTPS.");
  process.exit(1);
}
const hostname = parsed.hostname.toLowerCase();
const allowed = new Set(["127.0.0.1", "localhost", "example.supabase.co"]);
if (!allowed.has(hostname)) {
  console.error(`E2E blocked: refusing non-local Supabase target (${hostname}).`);
  process.exit(1);
}
if (process.env.RENTFLOW_E2E !== "1") {
  console.error("E2E blocked: RENTFLOW_E2E must equal 1.");
  process.exit(1);
}
