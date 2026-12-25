import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { createPrivateClient } from "@/lib/supabase/private";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" };
function unavailable() {
  return NextResponse.json({ status: "temporarily_unavailable", notice: "A verificação está temporariamente indisponível." }, { status: 503, headers });
}
function notFound() {
  return NextResponse.json({ status: "not_found", notice: "Certificado não encontrado." }, { status: 404, headers });
}
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) return notFound();
  const secret = process.env.NEXT_PRIVATE_SUPABASE_KEY;
  const ip = request.headers.get("x-real-ip")?.trim() || (process.env.NODE_ENV === "development" ? "127.0.0.1" : "");
  if (!secret || !ip) return unavailable();
  const ipHash = createHmac("sha256", secret).update(ip).digest("hex");
  try {
    const supabase = createPrivateClient();
    const { data, error } = await supabase.rpc("verify_rental_contract_certificate_rate_limited", { p_token: token, p_ip_hash: ipHash });
    if (error) return unavailable();
    if (!data) return notFound();
    if (typeof data === "object" && data !== null && "status" in data && data.status === "rate_limited") {
      return NextResponse.json({ status: "rate_limited", notice: "Limite de verificações atingido. Tente novamente dentro de um minuto." }, { status: 429, headers: { ...headers, "Retry-After": "60" } });
    }
    return NextResponse.json(data, { headers });
  } catch {
    return unavailable();
  }
}
