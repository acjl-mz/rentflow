import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { isUuid } from "@/lib/core/request-validation";
import { parseDateOnly } from "@/lib/core/operational-validation";
import { getBusinessPermissions } from "@/lib/core/business-permissions";

export const dynamic = "force-dynamic";
const BUCKET = "rentflow-vehicle-documents";
const MAX_BYTES = 10 * 1024 * 1024;
const MIME_EXTENSIONS: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};
const TYPES = ["registration", "insurance", "inspection", "ownership", "authorisation", "other"];

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  const vehicleId = request.nextUrl.searchParams.get("vehicle_id");
  if (!vehicleId || !isUuid(vehicleId)) return NextResponse.json({ error: "Viatura inválida." }, { status: 422 });

  const { data: vehicle, error: vehicleError } = await supabase.from("vehicles").select("id").eq("id", vehicleId).eq("business_id", business.id).maybeSingle();
  if (vehicleError) return NextResponse.json({ error: "Não foi possível validar a viatura." }, { status: 500 });
  if (!vehicle) return NextResponse.json({ error: "Viatura não encontrada." }, { status: 404 });
  const { data, error } = await supabase.from("vehicle_documents").select("id,document_type,original_filename,mime_type,size_bytes,expires_at,created_at,object_path").eq("business_id", business.id).eq("vehicle_id", vehicleId).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Não foi possível consultar documentos." }, { status: 500 });

  const documents = await Promise.all((data ?? []).map(async (item) => {
    const { data: signed, error: signError } = await supabase.storage.from(BUCKET).createSignedUrl(item.object_path, 300, { download: item.original_filename });
    if (signError || !signed?.signedUrl) throw new Error("Não foi possível gerar acesso temporário a um documento.");
    const { object_path: _privatePath, ...safeItem } = item;
    return { ...safeItem, download_url: signed.signedUrl };
  })).catch(() => null);
  if (!documents) return NextResponse.json({ error: "Não foi possível preparar o acesso aos documentos." }, { status: 500 });
  const permissions = getBusinessPermissions(business.role);
  return NextResponse.json({ documents, can_upload: permissions.canUploadVehicleDocuments, can_delete: permissions.canDeleteVehicleDocuments });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });

  if (!getBusinessPermissions(business.role).canUploadVehicleDocuments) return NextResponse.json({ error: "Sem permissão para carregar documentos." }, { status: 403 });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Não foi possível ler o formulário do documento." }, { status: 400 });
  }
  const vehicleId = form.get("vehicle_id");
  const documentType = form.get("document_type");
  const expiresAt = form.get("expires_at");
  const file = form.get("file");
  if (typeof vehicleId !== "string" || !isUuid(vehicleId) || typeof documentType !== "string" || !TYPES.includes(documentType) || !(file instanceof File)) {
    return NextResponse.json({ error: "Dados do documento inválidos." }, { status: 422 });
  }
  if (!MIME_EXTENSIONS[file.type] || file.size < 1 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Formato ou dimensão do ficheiro não permitido." }, { status: 422 });
  }
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const validSignature =
    (file.type === "application/pdf" && new TextDecoder().decode(header.slice(0, 5)) === "%PDF-") ||
    (file.type === "image/jpeg" && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) ||
    (file.type === "image/png" && header.length === 8 &&
      header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47 &&
      header[4] === 0x0d && header[5] === 0x0a && header[6] === 0x1a && header[7] === 0x0a);
  if (!validSignature) return NextResponse.json({ error: "O conteúdo do ficheiro não corresponde ao formato declarado." }, { status: 422 });
  if (expiresAt !== null && typeof expiresAt !== "string") return NextResponse.json({ error: "Data de validade inválida." }, { status: 422 });
  const expiry = typeof expiresAt === "string" && expiresAt.trim() ? parseDateOnly(expiresAt.trim()) : null;
  if (typeof expiresAt === "string" && expiresAt.trim() && !expiry) return NextResponse.json({ error: "Data de validade inválida." }, { status: 422 });

  const { data: vehicle, error: vehicleError } = await supabase.from("vehicles").select("id").eq("id", vehicleId).eq("business_id", business.id).maybeSingle();
  if (vehicleError) return NextResponse.json({ error: "Não foi possível validar a viatura." }, { status: 500 });
  if (!vehicle) return NextResponse.json({ error: "Viatura não encontrada." }, { status: 404 });
  const path = business.id + "/" + vehicleId + "/" + crypto.randomUUID() + "." + MIME_EXTENSIONS[file.type];
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return NextResponse.json({ error: "Não foi possível guardar o ficheiro." }, { status: 400 });

  const filename = file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 180) || "documento." + MIME_EXTENSIONS[file.type];
  const { data, error: insertError } = await supabase.from("vehicle_documents").insert({
    business_id: business.id, vehicle_id: vehicleId, document_type: documentType,
    original_filename: filename, object_path: path, mime_type: file.type,
    size_bytes: file.size, expires_at: expiry, uploaded_by: user.id,
  }).select("id,document_type,original_filename,mime_type,size_bytes,expires_at,created_at").single();
  if (insertError) {
    const { error: cleanupError } = await supabase.storage.from(BUCKET).remove([path]);
    return NextResponse.json({
      error: cleanupError
        ? "Os metadados falharam e o ficheiro privado ficou pendente de limpeza administrativa."
        : "Não foi possível registar os metadados do documento.",
    }, { status: 400 });
  }
  return NextResponse.json({ document: data }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canDeleteVehicleDocuments) return NextResponse.json({ error: "Sem permissão para remover documentos." }, { status: 403 });
  const id = request.nextUrl.searchParams.get("id");
  if (!id || !isUuid(id)) return NextResponse.json({ error: "Documento inválido." }, { status: 422 });

  const { data: document, error: readError } = await supabase.from("vehicle_documents").select("id,object_path").eq("id", id).eq("business_id", business.id).maybeSingle();
  if (readError) return NextResponse.json({ error: "Não foi possível consultar o documento." }, { status: 500 });
  if (!document) return NextResponse.json({ error: "Documento não encontrado." }, { status: 404 });
  const { data: deleted, error: deleteError } = await supabase.from("vehicle_documents").delete()
    .eq("id", id).eq("business_id", business.id).select("id").maybeSingle();
  if (deleteError) return NextResponse.json({ error: "Não foi possível remover o registo documental." }, { status: 400 });
  if (!deleted) return NextResponse.json({ error: "Não tem permissão para remover este documento." }, { status: 403 });
  const { error: removeError } = await supabase.storage.from(BUCKET).remove([document.object_path]);
  if (removeError) return NextResponse.json({ deleted: true, warning: "Registo removido; ficheiro privado órfão requer limpeza administrativa." }, { status: 202 });
  return NextResponse.json({ deleted: true });
}
