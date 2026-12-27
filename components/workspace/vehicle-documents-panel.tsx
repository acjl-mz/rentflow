"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type VehicleDocument = {
  id: string;
  document_type: string;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
  expires_at: string | null;
  created_at: string;
  download_url: string;
};

const labels: Record<string, string> = {
  registration: "Livrete",
  insurance: "Seguro",
  inspection: "Inspecção",
  ownership: "Propriedade",
  authorisation: "Autorização",
  other: "Outro",
};

export function VehicleDocumentsPanel({ vehicleId }: { vehicleId: string }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<VehicleDocument[]>([]);
  const [canDelete, setCanDelete] = useState(false);
  const [canUpload, setCanUpload] = useState(false);
  const [documentType, setDocumentType] = useState("registration");
  const [expiresAt, setExpiresAt] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/core/vehicles/documents?vehicle_id=" + encodeURIComponent(vehicleId), { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Não foi possível consultar documentos.");
    setRows(payload.documents ?? []);
    setCanDelete(payload.can_delete === true);
    setCanUpload(payload.can_upload === true);
  }, [vehicleId]);

  useEffect(() => {
    if (open) void load().catch((cause) => setError(cause instanceof Error ? cause.message : "Falha ao consultar documentos."));
  }, [open, load]);

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.set("vehicle_id", vehicleId);
      body.set("document_type", documentType);
      if (expiresAt) body.set("expires_at", expiresAt);
      body.set("file", file);
      const response = await fetch("/api/core/vehicles/documents", { method: "POST", body });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível carregar o documento.");
      setFile(null);
      setExpiresAt("");
      const input = document.getElementById("vehicle-document-" + vehicleId) as HTMLInputElement | null;
      if (input) input.value = "";
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao carregar documento.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Remover este documento?")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/core/vehicles/documents?id=" + encodeURIComponent(id), { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível remover documento.");
      await load();
      if (typeof payload.warning === "string" && payload.warning) setError(payload.warning);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao remover documento.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="vehicle-documents-tools">
      <button type="button" className="secondary-button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? "Fechar documentos" : "Documentos"}
      </button>
      {open && (
        <div className="vehicle-documents-panel">
          {error && <p className="workspace-error" role="alert">{error}</p>}
          {rows.length === 0 ? <p>Sem documentos registados.</p> : rows.map((item) => (
            <div className="vehicle-document-item" key={item.id}>
              <a href={item.download_url} target="_blank" rel="noreferrer">{labels[item.document_type] ?? item.document_type}: {item.original_filename}</a>
              <small>{(item.size_bytes / 1024).toFixed(0)} KB · {item.expires_at ? "Validade: " + new Date(item.expires_at + "T00:00:00").toLocaleDateString("pt-MZ") : "Sem data de validade"}</small>
              {canDelete && <button type="button" className="secondary-button" disabled={busy} onClick={() => void remove(item.id)}>Remover</button>}
            </div>
          ))}
          {canUpload && <form className="business-form" onSubmit={upload}>
            <label>Tipo de documento<select value={documentType} onChange={(event) => setDocumentType(event.target.value)}>
              <option value="registration">Livrete</option><option value="insurance">Seguro</option><option value="inspection">Inspecção</option><option value="ownership">Propriedade</option><option value="authorisation">Autorização</option><option value="other">Outro</option>
            </select></label>
            <label>Validade (opcional)<input type="date" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} /></label>
            <label>Ficheiro PDF, JPG ou PNG (máx. 10 MB)<input id={"vehicle-document-" + vehicleId} type="file" accept="application/pdf,image/jpeg,image/png" required onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></label>
            <button className="auth-submit" disabled={busy || !file}>{busy ? "A carregar…" : "Carregar documento"}</button>
          </form>}
        </div>
      )}
    </div>
  );
}
