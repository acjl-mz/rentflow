"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { formatLocalDateTimeInput } from "@/lib/core/reservation-calendar";

type Extension = {
  id: string;
  requested_end_at: string;
  reason: string | null;
  status: "pending" | "approved" | "rejected";
  decision_note: string | null;
  additional_days: number | null;
  additional_amount: number | null;
  created_at: string;
};

export function ReservationExtensionTools({
  reservationId,
  currentEndAt,
  reservationStatus,
}: {
  reservationId: string;
  currentEndAt: string;
  reservationStatus: string;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Extension[]>([]);
  const [requestedEnd, setRequestedEnd] = useState(() => formatLocalDateTimeInput(new Date(new Date(currentEndAt).getTime() + 86400000)));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [canRequest, setCanRequest] = useState(false);
  const [canDecide, setCanDecide] = useState(false);

  useEffect(() => {
    const currentEnd = new Date(currentEndAt);
    if (Number.isFinite(currentEnd.getTime())) {
      setRequestedEnd(formatLocalDateTimeInput(new Date(currentEnd.getTime() + 86400000)));
    }
  }, [currentEndAt]);

  const load = useCallback(async () => {
    const response = await fetch("/api/core/reservation-extensions?reservation_id=" + encodeURIComponent(reservationId), { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Não foi possível consultar extensões.");
    setRows(payload.extensions ?? []);
    setCanRequest(payload.can_request === true);
    setCanDecide(payload.can_decide === true);
  }, [reservationId]);

  useEffect(() => {
    if (open) void load().catch((cause) => setError(cause instanceof Error ? cause.message : "Falha ao consultar extensões."));
  }, [open, load]);

  async function requestExtension(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const end = new Date(requestedEnd);
      if (!Number.isFinite(end.getTime()) || end <= new Date(currentEndAt)) throw new Error("A nova data deve ser posterior ao fim actual.");
      const response = await fetch("/api/core/reservation-extensions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservation_id: reservationId, requested_end_at: end.toISOString(), reason }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível submeter o pedido.");
      setReason("");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao submeter pedido.");
    } finally {
      setBusy(false);
    }
  }

  async function decide(extensionId: string, decision: "approve" | "reject") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/core/reservation-extensions/" + extensionId, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível decidir o pedido.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao decidir pedido.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="reservation-extension-tools">
      <button type="button" className="secondary-button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? "Fechar extensões" : "Extensões"}
      </button>
      {open && (
        <div className="reservation-extension-panel">
          {error && <p className="workspace-error" role="alert">{error}</p>}
          {rows.length === 0 ? <p>Sem pedidos de extensão.</p> : rows.map((item) => (
            <div className="reservation-extension-item" key={item.id}>
              <b>{new Date(item.requested_end_at).toLocaleString("pt-MZ")}</b>
              <span>{item.status === "pending" ? "Pendente" : item.status === "approved" ? "Aprovada" : "Rejeitada"}</span>
              {item.reason && <small>{item.reason}</small>}
              {item.status === "approved" && <small>+{item.additional_days ?? 0} dia(s) · {Number(item.additional_amount ?? 0).toLocaleString("pt-MZ")} MZN</small>}
              {item.decision_note && <small>{item.decision_note}</small>}
              {item.status === "pending" && canDecide && (
                <div>
                  <button type="button" className="secondary-button" disabled={busy} onClick={() => void decide(item.id, "approve")}>Aprovar</button>{" "}
                  <button type="button" className="secondary-button" disabled={busy} onClick={() => void decide(item.id, "reject")}>Rejeitar</button>
                </div>
              )}
            </div>
          ))}
          {reservationStatus === "confirmed" && canRequest && (
            <form className="business-form" onSubmit={requestExtension}>
              <label>Nova data de fim<input type="datetime-local" required value={requestedEnd} min={formatLocalDateTimeInput(currentEndAt)} onChange={(event) => setRequestedEnd(event.target.value)} /></label>
              <label>Motivo<textarea maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
              <button className="auth-submit" disabled={busy}>{busy ? "A processar…" : "Registar pedido"}</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
