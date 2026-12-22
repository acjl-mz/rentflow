import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createPrivateClient } from "@/lib/supabase/private";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string; evidenceId: string }> }) {
  const { token, evidenceId } = await params;
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token) || !isUuid(evidenceId)) {
    return NextResponse.json({ error: "Evidência não encontrada." }, { status: 404, headers: { "Cache-Control": "no-store, private" } });
  }

  const publicClient = await createClient();
  const { data, error } = await publicClient.rpc("get_rental_customer_evidence_path", {
    p_token: token,
    p_evidence_id: evidenceId,
  });
  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json({ error: "Evidência não encontrada ou ligação expirada." }, { status: 404, headers: { "Cache-Control": "no-store, private" } });
  }

  const access = data as { bucket?: unknown; path?: unknown };
  if (access.bucket !== "rentflow-vehicle-documents" || typeof access.path !== "string" || !access.path.length) {
    return NextResponse.json({ error: "Evidência não encontrada." }, { status: 404, headers: { "Cache-Control": "no-store, private" } });
  }

  const privateClient = createPrivateClient();
  const { data: signed, error: signError } = await privateClient.storage
    .from("rentflow-vehicle-documents")
    .createSignedUrl(access.path, 120, { download: false });

  if (signError || !signed?.signedUrl) {
    return NextResponse.json({ error: "Não foi possível disponibilizar a evidência." }, { status: 503, headers: { "Cache-Control": "no-store, private" } });
  }

  return NextResponse.redirect(signed.signedUrl, {
    status: 302,
    headers: {
      "Cache-Control": "no-store, private",
      "Referrer-Policy": "no-referrer",
    },
  });
}
