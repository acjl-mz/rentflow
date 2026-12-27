"use client";

import { useEffect, useMemo, useState } from "react";

type Contract = { id: string; contract_number: string; status: string };
type Proof = { id: string; media_type: string; file_size_bytes: number; uploaded_at: string; signed_url: string | null };
type Distribution = { beneficiary_type: string; amount: number; currency_code: string };
type Payment = { id: string; status: string; amount: number; currency_code: string; method: string; provider_reference: string | null; created_at: string; proofs: Proof[]; distributions: Distribution[] };
type Charge = { id: string; contract_id: string; charge_type: string; description: string; amount: number; currency_code: string; due_at: string | null; status: string; paid_amount: number; pending_amount: number; outstanding_amount: number; payments: Payment[] };
type Rule = { id: string; lessor_share_bps: number; platform_share_bps: number; valid_from: string; valid_until: string | null; currency_code: string };

const statusLabels: Record<string, string> = {
  unpaid: "Por pagar", partially_paid: "Parcialmente paga", paid: "Paga",
  proof_submitted: "Comprovativo submetido", under_review: "Em verificação",
  confirmed: "Confirmado", rejected: "Rejeitado", cancelled: "Cancelada", expired: "Expirada",
};
const chargeTypes: Record<string, string> = { rental: "Aluguer", extension: "Extensão", additional: "Encargo adicional" };
const money = (value: number, code: string) => new Intl.NumberFormat("pt-MZ", { style: "currency", currency: code || "MZN", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
const date = (value: string) => new Intl.DateTimeFormat("pt-MZ", { dateStyle: "medium" }).format(new Date(value));
const localDateTimeInput = (value: Date) => new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const statusClass = (value: string) => ["paid", "confirmed"].includes(value) ? "confirmed" : ["proof_submitted", "under_review"].includes(value) ? "review" : ["rejected", "cancelled", "expired", "unpaid", "partially_paid"].includes(value) ? "pending" : "";

export function PaymentManager({ currency }: { currency: string }) {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [charges, setCharges] = useState<Charge[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [contractId, setContractId] = useState("");
  const [type, setType] = useState("rental");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [lessor, setLessor] = useState("");
  const [platform, setPlatform] = useState("");
  const [validFrom, setValidFrom] = useState(() => localDateTimeInput(new Date()));
  const [validUntil, setValidUntil] = useState("");
  const [rejection, setRejection] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const contractNumbers = useMemo(() => new Map(contracts.map((contract) => [contract.id, contract.contract_number])), [contracts]);

  async function load() {
    const [contractResponse, chargeResponse] = await Promise.all([
      fetch("/api/core/contracts", { cache: "no-store" }),
      fetch("/api/core/charges", { cache: "no-store" }),
    ]);
    const [contractPayload, chargePayload] = await Promise.all([contractResponse.json(), chargeResponse.json()]);
    if (!contractResponse.ok || !chargeResponse.ok) throw new Error(contractPayload.error ?? chargePayload.error ?? "Falha ao carregar dados financeiros.");
    setContracts(Array.isArray(contractPayload.contracts) ? contractPayload.contracts : []);
    setCharges(Array.isArray(chargePayload.charges) ? chargePayload.charges : []);
    setRules(Array.isArray(chargePayload.rules) ? chargePayload.rules : []);
  }

  useEffect(() => {
    void load().catch((caught) => setError(caught instanceof Error ? caught.message : "Falha ao carregar pagamentos."))
      .finally(() => setLoading(false));
  }, []);

  async function action(url: string, body: unknown, method = "POST") {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Operação não concluída.");
      await load();
      setNotice("Operação registada com sucesso.");
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Falha na operação.");
      return false;
    } finally { setBusy(false); }
  }

  async function createCharge(event: React.FormEvent) {
    event.preventDefault();
    const saved = await action("/api/core/charges", { contract_id: contractId, charge_type: type, description, amount: Number(amount), due_at: due ? new Date(due).toISOString() : null });
    if (saved) { setDescription(""); setAmount(""); setDue(""); }
  }

  async function createRule(event: React.FormEvent) {
    event.preventDefault();
    const saved = await action("/api/core/distribution-rules", { lessor_share_bps: Math.round(Number(lessor) * 100), platform_share_bps: Math.round(Number(platform) * 100), valid_from: new Date(validFrom).toISOString(), valid_until: validUntil ? new Date(validUntil).toISOString() : null });
    if (saved) { setLessor(""); setPlatform(""); setValidUntil(""); setValidFrom(localDateTimeInput(new Date())); }
  }

  return <section className="payment-workspace" aria-busy={loading || busy}>
    <article className="workspace-card">
      <span className="workspace-card-kicker">NOVA COBRANÇA</span>
      <h2>Registar valor devido</h2>
      <p>Associe cada cobrança a um contrato emitido. A confirmação do recebimento é sempre feita pelo servidor após revisão.</p>
      {error && <p className="workspace-error" role="alert">{error}</p>}
      {notice && <p className="contract-success" role="status">{notice}</p>}
      <form className="template-publish-grid" onSubmit={createCharge}>
        <label>Contrato<select required value={contractId} onChange={(event) => setContractId(event.target.value)}><option value="">Seleccione um contrato</option>{contracts.filter((contract) => contract.status === "issued").map((contract) => <option key={contract.id} value={contract.id}>{contract.contract_number}</option>)}</select></label>
        <label>Tipo de cobrança<select value={type} onChange={(event) => setType(event.target.value)}>{Object.entries(chargeTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="template-body-field">Descrição<input required minLength={3} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Ex.: Renda referente ao período contratado" /></label>
        <label>Montante ({currency})<input type="number" min="0.01" step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
        <label>Data de vencimento (opcional)<input type="datetime-local" value={due} onChange={(event) => setDue(event.target.value)} /></label>
        <button className="auth-submit" disabled={busy || loading || !contractId}>{busy ? "A guardar…" : "Criar cobrança"}</button>
      </form>
      {contracts.filter((contract) => contract.status === "issued").length === 0 && !loading && <p className="workspace-empty">Não existem contratos emitidos disponíveis para cobrança.</p>}
    </article>

    <article className="workspace-card">
      <span className="workspace-card-kicker">DISTRIBUIÇÃO FINANCEIRA</span>
      <h2>Regra de distribuição</h2>
      <p>Configure a comissão da plataforma e a parcela do locador segundo o acordo comercial. O RentFlow apenas calcula e regista a repartição: não recebe, guarda nem transfere fundos.</p>
      <form className="template-publish-grid" onSubmit={createRule}>
        <label>Parcela do locador (%)<input type="number" min="0" max="100" step="0.01" required value={lessor} onChange={(event) => setLessor(event.target.value)} /></label>
        <label>Parcela da plataforma (%)<input type="number" min="0" max="100" step="0.01" required value={platform} onChange={(event) => setPlatform(event.target.value)} /></label>
        <label>Válida desde<input type="datetime-local" required value={validFrom} onChange={(event) => setValidFrom(event.target.value)} /></label>
        <label>Válida até (opcional)<input type="datetime-local" min={validFrom} value={validUntil} onChange={(event) => setValidUntil(event.target.value)} /></label>
        <button className="auth-submit" disabled={busy || loading || !lessor || !platform || !validFrom || (validUntil !== "" && new Date(validUntil) <= new Date(validFrom)) || Math.round(Number(lessor) * 100) + Math.round(Number(platform) * 100) !== 10000}>{busy ? "A guardar…" : "Guardar regra"}</button>
      </form>
      <div className="payment-rule-list">{loading ? <p role="status">A carregar regras comerciais…</p> : rules.length === 0 ? <p>Ainda não existem regras configuradas. Defina a repartição acordada antes de calcular distribuições.</p> : rules.map((rule) => <p key={rule.id}><b>{rule.currency_code}</b> · Locador {rule.lessor_share_bps / 100}% · Plataforma {rule.platform_share_bps / 100}% · desde {date(rule.valid_from)}{rule.valid_until ? " · até " + date(rule.valid_until) : " · vigente"}</p>)}</div>
    </article>

    <article className="workspace-card">
      <span className="workspace-card-kicker">MOVIMENTOS FINANCEIROS</span>
      <h2>Cobranças e recebimentos</h2>
      <div className="payment-balance-grid"><div><small>Total cobrado</small><b>{money(charges.reduce((sum, charge) => sum + charge.amount, 0), currency)}</b></div><div><small>Confirmado</small><b>{money(charges.reduce((sum, charge) => sum + charge.paid_amount, 0), currency)}</b></div><div><small>Em validação</small><b>{money(charges.reduce((sum, charge) => sum + charge.pending_amount, 0), currency)}</b></div><div><small>Por receber</small><b>{money(charges.reduce((sum, charge) => sum + charge.outstanding_amount, 0), currency)}</b></div></div>
      {loading ? <p role="status">A carregar movimentos financeiros…</p> : charges.length === 0 ? <p>Ainda não existem cobranças.</p> : charges.map((charge) => <div className="payment-charge" key={charge.id}>
        <div className="payment-charge-heading"><b>{charge.description}</b><span className={"status " + statusClass(charge.status)}>{statusLabels[charge.status] ?? "Estado em actualização"}</span></div>
        <p>{chargeTypes[charge.charge_type] ?? "Cobrança"} · Contrato {contractNumbers.get(charge.contract_id) ?? "—"}</p>
        <div className="payment-balance-grid"><div><small>Cobrado</small><b>{money(charge.amount, charge.currency_code)}</b></div><div><small>Confirmado</small><b>{money(charge.paid_amount, charge.currency_code)}</b></div><div><small>Em validação</small><b>{money(charge.pending_amount, charge.currency_code)}</b></div><div><small>Em aberto</small><b>{money(charge.outstanding_amount, charge.currency_code)}</b></div></div>
        {charge.due_at && <small>Vencimento: {date(charge.due_at)}</small>}
        {charge.payments.length === 0 ? <small>Sem pagamentos submetidos.</small> : charge.payments.map((payment) => <div className="payment-row" key={payment.id}>
          <span><b>{payment.method === "bank_transfer" ? "Transferência bancária" : payment.method === "mpesa_c2b" ? "M-Pesa C2B" : "Outro meio"}</b><small>{money(payment.amount, payment.currency_code)} · <span className={"status " + statusClass(payment.status)}>{statusLabels[payment.status] ?? "Estado em actualização"}</span> · {payment.provider_reference ?? "Sem referência"}</small><small>Recebido em {date(payment.created_at)}</small></span>
          {payment.proofs.map((proof) => <a key={proof.id} href={proof.signed_url ?? undefined} target="_blank" rel="noreferrer" aria-disabled={!proof.signed_url}>{proof.signed_url ? "Ver comprovativo" : "Comprovativo indisponível"}</a>)}
          {(payment.status === "proof_submitted" || payment.status === "under_review") && <div className="payment-actions"><button type="button" className="secondary-button" disabled={busy} onClick={() => void action("/api/core/payments/" + payment.id, { status: "confirmed" }, "PATCH")}>Confirmar</button><input aria-label="Motivo de rejeição" placeholder="Motivo (mín. 5 caracteres)" value={rejection[payment.id] ?? ""} onChange={(event) => setRejection((value) => ({ ...value, [payment.id]: event.target.value }))} /><button type="button" className="secondary-button" disabled={busy || (rejection[payment.id] ?? "").trim().length < 5} onClick={() => void action("/api/core/payments/" + payment.id, { status: "rejected", rejection_reason: rejection[payment.id] }, "PATCH")}>Rejeitar</button></div>}
          {payment.status === "confirmed" && payment.distributions.length === 0 && <button type="button" className="secondary-button" disabled={busy || rules.length === 0} onClick={() => void action("/api/core/payments/" + payment.id + "/distribution", {})}>Calcular distribuição</button>}
          {payment.distributions.length > 0 && <small>Distribuição registada: {payment.distributions.map((line) => (line.beneficiary_type === "platform" ? "Comissão da plataforma" : "Parcela do locador") + " " + money(line.amount, line.currency_code)).join(" · ")}</small>}
        </div>)}
      </div>)}
    </article>

    <article className="workspace-card">
      <span className="workspace-card-kicker">CANAIS DE RECEBIMENTO</span>
      <h2>Meios de pagamento</h2>
      <p><b>Pagamento directo ao locador:</b> o locatário paga ao locador pelo meio acordado entre ambos e submete o comprovativo no link seguro. O locador verifica a entrada efectiva antes de confirmar.</p>
      <p><b>Política de comissão:</b> as percentagens são definidas exclusivamente pela administração global do RentFlow e não podem ser alteradas pelo negócio. A regra de distribuição regista a parcela comercial do RentFlow e a parcela do locador; não representa liquidação automática nem prova de transferência.</p>
      <p className="contract-legal-note">Não existe carteira, custódia, escrow, cobrança automática ou transferência de fundos nesta versão. Garantias/cauções permanecem indisponíveis até revisão jurídica específica.</p>
    </article>
  </section>;
}
