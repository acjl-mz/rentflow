"use client";

import { useEffect, useState } from "react";

type Payment = { id: string; method: string; status: string; amount: number; currency_code: string; created_at: string; provider_reference: string | null; rejection_reason: string | null };
type Charge = { id: string; charge_type: string; description: string; amount: number; currency_code: string; due_at: string | null; status: string; paid_amount: number; pending_amount: number; outstanding_amount: number; payments: Payment[] };
type LessorChannel = {id:string;channel_type:string;label:string;account_name:string;account_number:string;bank_name:string|null;branch_name:string|null;instructions:string};
type LessorPayment = {collection_mode:string;channels:LessorChannel[];api_fee_payer:string|null;api_fee_rate_bps:number;api_provider:string|null};

const paymentStatus: Record<string, string> = {
  proof_submitted: "Comprovativo submetido", under_review: "Em verificação",
  confirmed: "Pagamento confirmado", rejected: "Comprovativo rejeitado",
};
const chargeStatus: Record<string, string> = {
  unpaid: "Por pagar", partially_paid: "Parcialmente paga", paid: "Paga",
  cancelled: "Cancelada", expired: "Expirada",
};
const money = (value: number, code: string) => new Intl.NumberFormat("pt-MZ", { style: "currency", currency: code || "MZN", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
const date = (value: string) => new Intl.DateTimeFormat("pt-MZ", { dateStyle: "medium" }).format(new Date(value));

export function CustomerPaymentsPortal({ token }: { token: string }) {
  const [charges, setCharges] = useState<Charge[]>([]);
  const [lessorPayment, setLessorPayment] = useState<LessorPayment|null>(null);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [selectedChannels,setSelectedChannels]=useState<Record<string,string>>({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const response = await fetch("/api/rental/" + token + "/payments", { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Não foi possível carregar cobranças.");
    setCharges(Array.isArray(payload.charges) ? payload.charges : []);
    setLessorPayment(payload.lessor_payment ?? null);
  }

  useEffect(() => {
    setLoading(true);
    void load().catch((caught) => setError(caught instanceof Error ? caught.message : "Falha ao carregar cobranças."))
      .finally(() => setLoading(false));
  }, [token]);

  async function submit(chargeId: string) {
    const file = files[chargeId];
    if (!file) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const form = new FormData();
      form.set("charge_id", chargeId); form.set("amount", amounts[chargeId] ?? "");
      form.set("reference", refs[chargeId] ?? ""); form.set("payment_channel_id",selectedChannels[chargeId]??""); form.set("file", file);
      const response = await fetch("/api/rental/" + token + "/payments", { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha ao enviar comprovativo.");
      setNotice(payload.message ?? "Comprovativo submetido. Aguarde a validação do locador.");
      setFiles((value) => ({ ...value, [chargeId]: null }));
      setAmounts((value) => ({ ...value, [chargeId]: "" }));
      setRefs((value) => ({ ...value, [chargeId]: "" }));
      setSelectedChannels((value)=>({...value,[chargeId]:""}));
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Falha ao enviar comprovativo.");
    } finally { setBusy(false); }
  }

  return <article className="workspace-card" aria-busy={loading || busy}>
    <span className="workspace-card-kicker">PAGAMENTOS · ÁREA DO LOCATÁRIO</span>
    <h2>Cobranças e comprovativos</h2>
    <p>Consulte os valores associados ao seu contrato e envie o comprovativo da transferência. O pagamento é feito directamente ao locador; o RentFlow apenas regista o comprovativo e acompanha a validação. O envio não confirma o pagamento.</p>
    {error && <p className="workspace-error" role="alert">{error}</p>}
    {notice && <p className="contract-success" role="status">{notice}</p>}
    {lessorPayment && <section className="payment-customer-charge">
      <h3>Como pagar ao locador</h3>
      {lessorPayment.collection_mode === "rentflow_mpesa_api" ? <>
        <p>Pagamento integrado pela API M-Pesa RentFlow. Taxa de serviço: {lessorPayment.api_fee_rate_bps/100}% ({lessorPayment.api_fee_payer === "tenant_added" ? "acrescentada ao valor do inquilino" : "descontada ao valor do locador"}). O valor final será apresentado antes da confirmação.</p>
      </> : <>
        <p>O pagamento é efectuado directamente ao locador pelos canais abaixo. Estes pagamentos não têm a taxa da API RentFlow.</p>
        {lessorPayment.channels.length===0 ? <p>O locador ainda não publicou canais de pagamento.</p> : lessorPayment.channels.map(channel=><div className="payment-customer-history" key={channel.id}>
          <b>{channel.label} · {channel.channel_type.toUpperCase()}</b><p>{channel.account_name} · {channel.account_number}</p>{channel.bank_name&&<p>{channel.bank_name}{channel.branch_name?" · "+channel.branch_name:""}</p>}{channel.instructions&&<small>{channel.instructions}</small>}
        </div>)}
      </>}
    </section>}
    {loading ? <p role="status">A carregar cobranças…</p> : charges.length === 0 ? <div className="workspace-empty"><b>Ainda não existem cobranças.</b><p>Quando o locador emitir uma cobrança para este contrato, poderá consultar aqui o valor, vencimento e estado do pagamento.</p></div> : charges.map((charge) => <section key={charge.id} className="payment-customer-charge">
      <div className="payment-charge-heading"><b>{charge.description}</b><span className={"status " + (charge.status === "paid" ? "confirmed" : "pending")}>{chargeStatus[charge.status] ?? "Em processamento"}</span></div>
      <div className="payment-balance-grid"><div><small>Valor cobrado</small><b>{money(charge.amount, charge.currency_code)}</b></div><div><small>Confirmado</small><b>{money(charge.paid_amount, charge.currency_code)}</b></div><div><small>Em validação</small><b>{money(charge.pending_amount, charge.currency_code)}</b></div><div><small>Saldo disponível</small><b>{money(charge.outstanding_amount, charge.currency_code)}</b></div></div>
      {charge.due_at && <small>Vencimento: {date(charge.due_at)}</small>}
      {charge.payments.map((payment) => <div className="payment-customer-history" key={payment.id}>
        <p><b>{money(payment.amount, payment.currency_code)}</b> · {paymentStatus[payment.status] ?? "Estado em actualização"}</p>
        <small>{payment.method === "bank_transfer" ? "Transferência bancária" : payment.method === "mpesa_c2b" ? "M-Pesa" : "Outro meio"} · {date(payment.created_at)}{payment.provider_reference ? " · Referência " + payment.provider_reference : ""}</small>{payment.status === "rejected" && payment.rejection_reason && <p className="workspace-error" role="status"><b>Motivo indicado pelo locador:</b> {payment.rejection_reason}. Pode corrigir os dados e submeter novo comprovativo para o saldo ainda em aberto.</p>}
      </div>)}
      {lessorPayment?.collection_mode === "lessor_channels" && lessorPayment.channels.length===0 ? <p className="contract-legal-note">O locador ainda não disponibilizou canais de pagamento; contacte-o antes de efectuar a transferência.</p> : lessorPayment?.collection_mode === "rentflow_mpesa_api" ? <p className="contract-legal-note">Este pagamento deverá ser concluído pelo canal integrado M-Pesa. A submissão por comprovativo de canais próprios não está disponível para esta cobrança.</p> : charge.outstanding_amount > 0 && !["paid", "cancelled", "expired"].includes(charge.status) && <form className="business-form" onSubmit={(event) => { event.preventDefault(); void submit(charge.id); }}>
        <label>Valor transferido<input type="number" min="0.01" max={charge.outstanding_amount} step="0.01" required value={amounts[charge.id] ?? ""} onChange={(event) => setAmounts((value) => ({ ...value, [charge.id]: event.target.value }))} /></label>
        <small>O valor não pode exceder o saldo disponível. O pagamento é efectuado directamente ao locador, fora do RentFlow.</small>
        <label>Canal utilizado<select required value={selectedChannels[charge.id]??""} onChange={event=>setSelectedChannels(value=>({...value,[charge.id]:event.target.value}))}><option value="">Seleccione o canal usado</option>{lessorPayment?.channels.map(channel=><option key={channel.id} value={channel.id}>{channel.label} · {channel.channel_type.toUpperCase()} · {channel.account_number}</option>)}</select></label>
        <label>Referência bancária<input required minLength={3} maxLength={100} value={refs[charge.id] ?? ""} onChange={(event) => setRefs((value) => ({ ...value, [charge.id]: event.target.value }))} /></label>
        <label>Comprovativo (PDF, JPEG ou PNG)<input required type="file" accept="application/pdf,image/jpeg,image/png" onChange={(event) => setFiles((value) => ({ ...value, [charge.id]: event.target.files?.[0] ?? null }))} /></label>
        <small>Máximo 8 MB. O comprovativo é guardado em arquivo privado e só fica disponível aos utilizadores autorizados.</small>
        <button className="auth-submit" disabled={busy || loading || !files[charge.id] || !selectedChannels[charge.id] || !(Number(amounts[charge.id]) > 0) || Number(amounts[charge.id]) > charge.outstanding_amount}>{busy ? "A enviar…" : "Submeter comprovativo"}</button>
      </form>}
    </section>)}
  </article>;
}
