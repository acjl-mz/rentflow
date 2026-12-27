import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const context = await createApiContext(request);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  if (!context.business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  const { data, error } = await context.supabase.from("rental_contract_templates")
    .select("id,name,description,status,current_version,created_at,updated_at,rental_contract_template_versions(id,version_number,title,content_hash,published_at)")
    .is("business_id", null).eq("status", "active").order("name", { ascending: true });
  if (error) return NextResponse.json({ error: "Não foi possível consultar os modelos oficiais." }, { status: 500 });
  return NextResponse.json({ templates: data ?? [], ownership: "RentFlow" }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST() {
  return NextResponse.json({ error: "Os modelos contratuais são disponibilizados e geridos exclusivamente pelo RentFlow." }, { status: 403 });
}
