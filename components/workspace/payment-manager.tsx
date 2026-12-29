"use client";

import { useEffect, useMemo, useState } from "react";

type Contract = { id: string; contract_number: string; status: string };
type Proof = { id: string; media_type: string; file_size_bytes: number; uploaded_at: string; signed_url: string | null };
type Distribution = { beneficiary_type: string; amount: number; currency_code: string };
type Payment = { id: string; status: string; amount: number; currency_code: string; method: string; provider_reference: string | null; created_at: string; proofs: Proof[]; distributions: Distribution[] };
type Charge = { id: string; contract_id: string; charge_type: string; description: string; amount: number; currency_code: string; due_at: string | null; status: string; paid_amount: number; pending_amount: number; outstanding_amount: number; payments: Payment[] };
type Rule = { id: string; lessor_share_bps: number; platform_share_bps: number; valid_from: string; valid_until: string | null; currency_code: string };
type PaymentSettings = {collection_mode:string;api_fee_payer:string;business_type?:string|null;api_fee_rate_bps?:number|null};
type Channel = {id:string;channel_type:string;label:string;account_name:string;account_number:string;bank_name:string|null;branch_name:string|null;instructions:string;is_active:boolean};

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
  const [paymentSettings,setPaymentSettings]=useState<PaymentSettings>({collection_mode:"lessor_channels",api_fee_payer:"lessor_deducted"});
  const [lessorChannels,setOwnPaymentChannels]=useState<Channel[]>([]);
  const [platformChannels,setPlatformChannels]=useState<Channel[]>([]);
  const [channelType,setChannelType]=useState("mpesa");
  const [channelLabel,setChannelLabel]=useState("M-Pesa");
  const [channelAccountName,setChannelAccountName]=useState("");
  const [channelAccountNumber,setChannelAccountNumber]=useState("");
  const [channelBank,setChannelBank]=useState("");
  const [channelInstructions,setChannelInstructions]=useState("");
  const [contractId, setContractId] = useState("");
  const [type, setType] = useState("rental");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [rejection, setRejection] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const contractNumbers = useMemo(() => new Map(contracts.map((contract) => [contract.id, contract.contract_number])), [contracts]);

  async function load() {
    const [contractResponse, chargeResponse, settingsResponse] = await Promise.all([
      fetch("/api/core/contracts", { cache: "no-store" }),
      fetch("/api/core/charges", { cache: "no-store" }),
      fetch("/api/core/payment-settings", { cache: "no-store" }),
    ]);
    const [contractPayload, chargePayload, settingsPayload] = await Promise.all([contractResponse.json(), chargeResponse.json(), settingsResponse.json()]);
    if (!contractResponse.ok || !chargeResponse.ok || !settingsResponse.ok) throw new Error(contractPayload.error ?? chargePayload.error ?? settingsPayload.error ?? "Falha ao carregar dados financeiros.");
    setContracts(Array.isArray(contractPayload.contracts) ? contractPayload.contracts : []);
    setCharges(Array.isArray(chargePayload.charges) ? chargePayload.charges : []);
    setRules(Array.isArray(chargePayload.rules) ? chargePayload.rules : []);
    setPaymentSettings({...settingsPayload.settings ?? {collection_mode:"lessor_channels",api_fee_payer:"lessor_deducted"},business_type:settingsPayload.business_type??null,api_fee_rate_bps:settingsPayload.api_fee_rate_bps??null});
    setOwnPaymentChannels(settingsPayload.lessor_channels ?? []);
    setPlatformChannels(settingsPayload.platform_channels ?? []);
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

  async function savePaymentSettings(next:Partial<PaymentSettings>) {
    const updated={...paymentSettings,...next};
    const ok=await action("/api/core/payment-settings",updated,"PUT");
    if(ok)setPaymentSettings(updated);
  }
  async function addChannel(event:React.FormEvent) {
    event.preventDefault();
    const ok=await action("/api/core/payment-channels",{channel_type:channelType,label:channelLabel,account_name:channelAccountName,account_number:channelAccountNumber,bank_name:channelBank||null,instructions:channelInstructions});
    if(ok){setChannelAccountName("");setChannelAccountNumber("");setChannelBank("");setChannelInstructions("");}
  }
  async function toggleChannel(channel:Channel) {
    await action("/api/core/payment-channels/"+channel.id,{is_active:!channel.is_active},"PATCH");
  }

  async function createCharge(event: React.FormEvent) {
    event.preventDefault();
    const saved = await action("/api/core/charges", { contract_id: contractId, charge_type: type, description, amount: Number(amount), due_at: due ? new Date(due).toISOString() : null });
    if (saved) { setDescription(""); setAmount(""); setDue(""); }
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
      <span className="workspace-card-kicker">CONFIGURAÇÃO DE RECEBIMENTOS</span>
      <h2>Escolha dos canais de pagamento</h2>
      <p>O negócio escolhe se recebe através da API M-Pesa integrada RentFlow ou se apresenta os seus próprios canais. A comissão 80/20 da plataforma mantém-se independente da taxa de serviço da API.</p>
      <label>Canal de cobrança
        <select value={paymentSettings.collection_mode} onChange={e=>void savePaymentSettings({collection_mode:e.target.value})} disabled={busy}>
          <option value="lessor_channels">Utilizar os meus canais de pagamento</option>
          <option value="rentflow_mpesa_api">Utilizar API M-Pesa integrada RentFlow</option>
        </select>
      </label>
      {paymentSettings.collection_mode==="rentflow_mpesa_api" ? <>
        <p>A taxa fixa aplicada ao tipo de negócio registado é {paymentSettings.api_fee_rate_bps==null?"indisponível até à classificação do negócio":paymentSettings.api_fee_rate_bps/100+"%"}. A RentFlow define 12% para empresas e 10% para proprietários individuais.</p>
        <label>Quem suporta a taxa?
          <select value={paymentSettings.api_fee_payer} onChange={e=>void savePaymentSettings({api_fee_payer:e.target.value})} disabled={busy}>
            <option value="lessor_deducted">Descontar ao valor líquido do locador</option>
            <option value="tenant_added">Acrescentar ao valor pago pelo inquilino</option>
          </select>
        </label>
        <p className="contract-legal-note">A integração M-Pesa só poderá processar pagamentos depois da configuração das credenciais oficiais e validação de callbacks. A escolha fica registada por transacção. Não altera a regra 80/20.</p>
      </> : <>
        <h3>Os meus canais</h3>
        {lessorChannels.map(channel=><div className="payment-row" key={channel.id}>
          <span><b>{channel.label} · {channel.channel_type.toUpperCase()}</b><small>{channel.account_name} · {channel.account_number}</small><small>{channel.bank_name??""} {channel.instructions}</small></span>
          <button type="button" className="secondary-button" disabled={busy} onClick={()=>void toggleChannel(channel)}>{channel.is_active?"Desactivar":"Activar"}</button>
        </div>)}
        <form className="template-publish-grid" onSubmit={addChannel}>
          <label>Tipo<select value={channelType} onChange={e=>setChannelType(e.target.value)}><option value="mpesa">M-Pesa</option><option value="emola">e-Mola</option><option value="mkesh">M-Kesh</option><option value="bank">Banco</option></select></label>
          <label>Nome apresentado<input required value={channelLabel} onChange={e=>setChannelLabel(e.target.value)} maxLength={100}/></label>
          <label>Nome do titular<input required value={channelAccountName} onChange={e=>setChannelAccountName(e.target.value)} maxLength={160}/></label>
          <label>Número / conta<input required value={channelAccountNumber} onChange={e=>setChannelAccountNumber(e.target.value)} maxLength={120}/></label>
          {channelType==="bank"&&<label>Banco<input value={channelBank} onChange={e=>setChannelBank(e.target.value)}/></label>}
          <label>Instruções<textarea value={channelInstructions} onChange={e=>setChannelInstructions(e.target.value)} maxLength={1000}/></label>
          <button className="auth-submit" disabled={busy}>Adicionar canal</button>
        </form>
      </>}
      <h3>Canais oficiais RentFlow</h3>
      <p>Estes canais são utilizados pelo locador para pagar valores devidos à plataforma. Não são canais de recebimento das rendas dos inquilinos.</p>
      {platformChannels.length===0?<p>A administração RentFlow ainda não publicou canais oficiais.</p>:platformChannels.map(channel=><div className="payment-row" key={channel.id}><span><b>{channel.label} · {channel.channel_type.toUpperCase()}</b><small>{channel.account_name} · {channel.account_number}</small><small>{channel.bank_name??""} {channel.instructions}</small></span></div>)}
    </article>

    <article className="workspace-card">
      <span className="workspace-card-kicker">POLÍTICA DE DISTRIBUIÇÃO RENTFLOW</span>
      <h2>Comissão definida pela plataforma</h2>
      <p>A percentagem da plataforma e a parcela do locador são definidas exclusivamente pela administração global do RentFlow. Este negócio não pode editar, negociar ou substituir a política. Os valores apresentados são aplicados automaticamente à data de confirmação do recebimento.</p>
      <div className="payment-rule-list">{loading ? <p role="status">A carregar política comercial…</p> : rules.length === 0 ? <p>A política comercial ainda não foi publicada para esta moeda. O cálculo da distribuição ficará bloqueado até à sua configuração pela administração RentFlow.</p> : rules.filter((rule) => rule.currency_code === currency).map((rule) => <p key={rule.id}><b>{rule.currency_code}</b> · Parcela do locador {rule.lessor_share_bps / 100}% · Comissão RentFlow {rule.platform_share_bps / 100}% · desde {date(rule.valid_from)}{rule.valid_until ? " · até " + date(rule.valid_until) : " · vigente"}</p>)}</div>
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
          {payment.distributions.length > 0 && <small>Distribuição registada: {payment.distributions.map((line) => (line.beneficiary_type === "platform_api_fee" ? "Taxa API RentFlow" : line.beneficiary_type === "platform" ? "Comissão RentFlow 80/20" : "Parcela do locador líquida") + " " + money(line.amount, line.currency_code)).join(" · ")}</small>}
        </div>)}
      </div>)}
    </article>

    <article className="workspace-card">
      <span className="workspace-card-kicker">CANAIS DE RECEBIMENTO</span>
      <h2>Meios de pagamento</h2>
      <p><b>Pagamento directo ao locador:</b> o locatário paga ao locador pelo meio acordado entre ambos e submete o comprovativo no link seguro. O locador verifica a entrada efectiva antes de confirmar.</p>
      <p><b>Comissão da plataforma:</b> a regra de distribuição regista a parcela comercial do RentFlow e a parcela do locador. Não representa liquidação automática nem prova de transferência.</p>
      <p className="contract-legal-note">O RentFlow não recebe, guarda nem transfere fundos. Não existe carteira, custódia, escrow, cobrança automática ou transferência de fundos nesta versão. Garantias/cauções permanecem indisponíveis até revisão jurídica específica.</p>
    </article>
  </section>;
}
