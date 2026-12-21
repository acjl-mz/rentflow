import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV !== "development" || process.env.RENTFLOW_E2E !== "1") {
    return new NextResponse(null, { status: 404 });
  }
  const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!configuredUrl) return NextResponse.json({ ready: false, reason: "Supabase URL ausente." }, { status: 503 });
  let hostname = "";
  try { hostname = new URL(configuredUrl).hostname; } catch {
    return NextResponse.json({ ready: false, reason: "Supabase URL inválida." }, { status: 503 });
  }
  const safeHosts = new Set(["127.0.0.1", "localhost", "example.supabase.co"]);
  if (!safeHosts.has(hostname)) return NextResponse.json({ ready: false, reason: "O ambiente E2E recusou um destino Supabase remoto." }, { status: 503 });
  return NextResponse.json({
    ready: true,
    mode: "isolated-e2e",
    supabaseTarget: hostname === "example.supabase.co" ? "placeholder" : "local-disposable",
    externalPayments: false,
    externalEmail: false,
    externalStorage: false,
  });
}
