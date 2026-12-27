import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createPrivateClient } from "@/lib/supabase/private";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const privateHeaders = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };

function validImageSignature(bytes: Uint8Array, mediaType: string): boolean {
  if (mediaType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mediaType === "image/png") {
    return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e
      && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  }
  return false;
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) {
    return NextResponse.json({ error: "Ligação inválida ou expirada." }, { status: 404, headers: privateHeaders });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_FILE_SIZE + 128_000) {
    return NextResponse.json({ error: "A fotografia excede o limite de 4 MB." }, { status: 413, headers: privateHeaders });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Envie uma fotografia válida." }, { status: 400, headers: privateHeaders });
  }

  const inspectionId = form.get("inspection_id");
  const captionValue = form.get("caption");
  const file = form.get("file");
  if (typeof inspectionId !== "string" || !isUuid(inspectionId) || !(file instanceof File)) {
    return NextResponse.json({ error: "Dados da evidência inválidos." }, { status: 422, headers: privateHeaders });
  }
  const caption = typeof captionValue === "string" ? captionValue.trim() : "";
  if (caption.length > 500 || file.size < 1 || file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "A fotografia deve ter até 4 MB e uma legenda de no máximo 500 caracteres." }, { status: 413, headers: privateHeaders });
  }
  const mediaType = file.type;
  if (mediaType !== "image/jpeg" && mediaType !== "image/png") {
    return NextResponse.json({ error: "Formato não suportado. Envie uma fotografia JPEG ou PNG." }, { status: 415, headers: privateHeaders });
  }

  const privateClient = createPrivateClient();
  const { data: contextData, error: contextError } = await privateClient.rpc("get_rental_customer_evidence_upload_context", {
    p_token: token,
    p_inspection_id: inspectionId,
  });
  if (contextError || !contextData || typeof contextData !== "object" || Array.isArray(contextData)) {
    return NextResponse.json({ error: "Ligação inválida ou inspecção não encontrada." }, { status: 404, headers: privateHeaders });
  }
  const context = contextData as { business_id?: unknown; contract_id?: unknown; inspection_id?: unknown };
  if (!isUuid(context.business_id) || !isUuid(context.contract_id) || context.inspection_id !== inspectionId) {
    return NextResponse.json({ error: "Não foi possível validar a inspecção." }, { status: 404, headers: privateHeaders });
  }

  const fileBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(fileBuffer);
  if (!validImageSignature(bytes, mediaType)) {
    return NextResponse.json({ error: "O conteúdo do ficheiro não corresponde ao formato declarado." }, { status: 415, headers: privateHeaders });
  }

  const extension = mediaType === "image/jpeg" ? "jpg" : "png";
  const storagePath = `${context.business_id}/contracts/${context.contract_id}/inspections/${inspectionId}/customer/${randomUUID()}.${extension}`;
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const { error: uploadError } = await privateClient.storage
    .from("rentflow-vehicle-documents")
    .upload(storagePath, fileBuffer, { contentType: mediaType, cacheControl: "0", upsert: false });

  if (uploadError) {
    return NextResponse.json({ error: "Não foi possível guardar a fotografia em segurança." }, { status: 503, headers: privateHeaders });
  }

  try {
    const { data: evidenceId, error: registerError } = await privateClient.rpc("register_rental_customer_inspection_evidence", {
      p_token: token,
      p_inspection_id: inspectionId,
      p_storage_path: storagePath,
      p_media_type: mediaType,
      p_size: file.size,
      p_sha256: sha256,
      p_caption: caption || null,
    });

    if (registerError || typeof evidenceId !== "string" || !isUuid(evidenceId)) {
      await privateClient.storage.from("rentflow-vehicle-documents").remove([storagePath]);
      if (registerError?.code === "42501" || registerError?.code === "P0002") {
        return NextResponse.json({ error: "Ligação inválida ou inspecção não encontrada." }, { status: 404, headers: privateHeaders });
      }
      if (registerError?.code === "22023") {
        return NextResponse.json({ error: "Os dados da fotografia não são válidos." }, { status: 422, headers: privateHeaders });
      }
      return NextResponse.json({ error: "Não foi possível registar a fotografia." }, { status: 503, headers: privateHeaders });
    }

    return NextResponse.json({ evidence_id: evidenceId, message: "Fotografia adicionada ao histórico da inspecção." }, {
      status: 201,
      headers: privateHeaders,
    });
  } catch {
    try {
      await privateClient.storage.from("rentflow-vehicle-documents").remove([storagePath]);
    } catch {
      // Preserve the registration error; orphan cleanup can be retried operationally.
    }
    return NextResponse.json({ error: "Serviço de evidências temporariamente indisponível." }, { status: 503, headers: privateHeaders });
  }

  return NextResponse.json({ evidence_id: evidenceId, message: "Fotografia adicionada ao histórico da inspecção." }, {
    status: 201,
    headers: privateHeaders,
  });
}
