"use client";

import { useCallback, useEffect, useState } from "react";

type Reservation = { id: string; status: string; start_at: string; end_at: string; total_amount: number; currency_code: string; vehicles?: { registration_number: string; make: string; model: string } | null; customers?: { full_name: string } | null };
type Contract = { id: string; reservation_id: string; contract_number: string; status: string; issued_at: string | null; current_version: number | null; created_at: string; snapshot: Record<string, unknown> };
type TemplateVersion = { id:string; version_number:number; title:string; template_name:string };\ntype TenantLink = { url: string; expires_at: string };
const dateFormat = new Intl.DateTimeFormat("pt-MZ", { dateStyle: "medium", timeStyle: "short" });

export function ContractManager() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [reservationId, setReservationId] = useState("");
  const [templateVersions, setTemplateVersions] = useState<TemplateVersion[]>([]);
  const [templateByContract, setTemplateByContract] = useState<Record<string,string>>({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");\n  const [tenantLinks, setTenantLinks] = useState<Record<string,TenantLink>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [contractResponse, reservationResponse, templateResponse] = await Promise.all([
        fetch("/api/core/contracts", { cache: "no-store" }),
        fetch("/api/core/reservations", { cache: "no-store" }),
        fetch("/api/core/contract-templates", { cache: "no-store" }),
      ]);
      const [contractPayload, reservationPayload, templatePayload] = await Promise.all([contractResponse.json(), reservationResponse.json(), templateResponse.json()]);
      if (!contractResponse.ok || !reservationResponse.ok || !templateResponse.ok) throw new Error(contractPayload.error || reservationPayload.error || templatePayload.error || "Não foi possível carregar os contratos.");
      setContracts(contractPayload.contracts ?? []);
      setTemplateVersions((templatePayload.templates ?? []).flatMap((t: {name:string;rental_contract_template_versions?:{id:string;version_number:number;title:string}[]})=>(t.rental_contract_template_versions??[]).map(v=>({...v,template_name:t.name}))));
      setReservations((reservationPayload.reservations ?? []).filter((item: Reservation) => ["pending", "confirmed"].includes(item.status)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao carregar contratos.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function createContract() {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/core/contracts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reservation_id: reservationId }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível criar o contrato.");
      setMessage("Rascunho contratual criado com snapshot dos dados da reserva.");
      setReservationId("");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao criar contrato."); }
    finally { setBusy(false); }
  }

  async function issueContract(id: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/core/contracts/" + id + "/issue", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(templateByContract[id] ? { template_version_id: templateByContract[id] } : {}) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível emitir o contrato.");
      setMessage("Versão documental emitida e congelada no histórico. A emissão não representa assinatura ou aceitação jurídica.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao emitir contrato."); }
    finally { setBusy(false); }
  }

  async function createTenantLink(id: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/core/contracts/" + id + "/access-link", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível criar o acesso do locatário.");
      setTenantLinks(value => ({ ...value, [id]: payload as TenantLink }));
      setMessage("Acesso seguro criado. A ligação expira em sete dias; partilhe-a apenas com o locatário deste contrato.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao criar acesso."); }
    finally { setBusy(false); }
  }

  async function revokeTenantLinks(id: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/core/contracts/" + id + "/access-link", { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível revogar os acessos.");
      setTenantLinks(value => { const next = { ...value }; delete next[id]; return next; });
      setMessage(`Acessos revogados: ${payload.revoked ?? 0}.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao revogar acessos."); }
    finally { setBusy(false); }
  }

  const linkedReservations = new Set(contracts.map((item) => item.reservation_id));
  const reservationById = new Map(reservations.map((item) => [item.id, item]));
  const available = reservations.filter((item) => !linkedReservations.has(item.id));
  return <section className="contract-workspace">
    {error && <p className="workspace-error" role="alert">{error}</p>}
    {message && <p className="contract-success" role="status">{message}</p>}
    <article className="workspace-card">
      <span className="workspace-card-kicker">NOVO CONTRATO</span>
      <h2>Gerar a partir de uma reserva</h2>
      <p>O RentFlow guarda um snapshot da reserva, viatura, locatário e valores. A versão emitida fica imutável.</p>
      <div className="contract-create-row">
        <label>Reserva elegível
          <select value={reservationId} onChange={(event) => setReservationId(event.target.value)}>
            <option value="">Seleccione uma reserva pendente ou confirmada</option>
            {available.map((item) => <option key={item.id} value={item.id}>{item.vehicles?.registration_number ?? "Viatura"} · {item.customers?.full_name ?? "Sem cliente"} · {dateFormat.format(new Date(item.start_at))}</option>)}
          </select>
        </label>
        <button className="auth-submit" type="button" disabled={!reservationId || busy} onClick={() => void createContract()}>{busy ? "A guardar…" : "Criar rascunho"}</button>
      </div>
    </article>
    <article className="workspace-card">
      <div className="contract-list-heading"><div><span className="workspace-card-kicker">ARQUIVO CONTRATUAL</span><h2>{contracts.length} contrato(s)</h2></div><button className="secondary-button" type="button" disabled={loading} onClick={() => void load()}>Actualizar</button></div>
      {loading ? <p>A carregar contratos…</p> : contracts.length === 0 ? <p>Ainda não existem contratos para este negócio.</p> : <div className="table-wrap"><table><thead><tr><th>REFERÊNCIA</th><th>RESERVA</th><th>ESTADO</th><th>VERSÃO</th><th>EMISSÃO</th><th>ACÇÃO</th></tr></thead><tbody>
        {contracts.map((item) => <tr key={item.id}><td><b>{item.contract_number}</b></td><td>{reservationById.has(item.reservation_id) ? <><b>{reservationById.get(item.reservation_id)?.vehicles?.registration_number ?? "Viatura"}</b><small>{reservationById.get(item.reservation_id)?.customers?.full_name ?? "Cliente não identificado"} · {dateFormat.format(new Date(reservationById.get(item.reservation_id)!.start_at))}</small></> : "Reserva associada"}</td><td>{item.status === "issued" ? "Emitido" : item.status === "void" ? "Anulado" : "Rascunho"}</td><td>{item.current_version ?? "—"}</td><td>{item.issued_at ? dateFormat.format(new Date(item.issued_at)) : "—"}</td><td>{item.status === "draft" ? <div className="template-publish-grid"><select aria-label={"Modelo contratual para "+item.contract_number} value={templateByContract[item.id]??""} onChange={e=>setTemplateByContract(v=>({...v,[item.id]:e.target.value}))}><option value="">Seleccione um modelo oficial</option>{templateVersions.map(v=><option key={v.id} value={v.id}>{v.template_name} · v{v.version_number} · {v.title}</option>)}</select><button className="secondary-button" type="button" disabled={busy || !templateByContract[item.id]} onClick={() => void issueContract(item.id)}>Emitir versão</button></div> : <div className="template-publish-grid"><button className="secondary-button" type="button" disabled={busy} onClick={() => void createTenantLink(item.id)}>Criar acesso do locatário</button><button className="secondary-button" type="button" disabled={busy} onClick={() => void revokeTenantLinks(item.id)}>Revogar acessos</button>{tenantLinks[item.id] && <><input aria-label={"Ligação segura do locatário "+item.contract_number} readOnly value={tenantLinks[item.id].url}/><button className="secondary-button" type="button" onClick={() => void navigator.clipboard.writeText(tenantLinks[item.id].url)}>Copiar ligação</button><small>Válida até {dateFormat.format(new Date(tenantLinks[item.id].expires_at))}</small></>}</div>}</td></tr>)}
      </tbody></table></div>}
    </article>
    <p className="contract-legal-note">A emissão cria um registo e uma versão documental imutável. Não constitui assinatura electrónica, aceitação pelo locatário nem validação jurídica do conteúdo.</p>
  </section>;
}
