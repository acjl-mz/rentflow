import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { businessApiRequest } from "../lib/business-api";

type Contract = { id: string; contract_number: string; status: string };
type Proof = { id: string; signed_url: string | null; media_type: string };
type Distribution = { beneficiary_type: string; amount: number; currency_code: string };
type Payment = { id: string; status: string; amount: number; currency_code: string; method: string; provider_reference: string | null; proofs: Proof[]; distributions: Distribution[] };
type Charge = { id: string; contract_id: string; description: string; charge_type: string; amount: number; currency_code: string; status: string; paid_amount: number; pending_amount: number; outstanding_amount: number; payments: Payment[] };
type Rule = { id: string; currency_code: string; lessor_share_bps: number; platform_share_bps: number; valid_from: string; valid_until: string | null };

const paymentLabels: Record<string,string> = { proof_submitted:"Comprovativo submetido",under_review:"Em verificação",confirmed:"Confirmado",rejected:"Rejeitado" };
const chargeLabels: Record<string,string> = { unpaid:"Por pagar",partially_paid:"Parcialmente paga",paid:"Paga",cancelled:"Cancelada",expired:"Expirada" };
const money = (amount:number,currency:string) => new Intl.NumberFormat("pt-MZ",{style:"currency",currency:currency||"MZN",minimumFractionDigits:2,maximumFractionDigits:2}).format(amount);
const date = (value:string) => new Intl.DateTimeFormat("pt-MZ",{dateStyle:"medium"}).format(new Date(value));
const formatLocalDateTime = (value:Date) => {
  const pad=(part:number)=>String(part).padStart(2,"0");
  return pad(value.getDate())+"/"+pad(value.getMonth()+1)+"/"+value.getFullYear()+" "+pad(value.getHours())+":"+pad(value.getMinutes());
};
const parseLocalDateTime = (value:string):Date|null => {
  const match=/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/.exec(value.trim());
  if(!match)return null;
  const [,day,month,year,hour,minute]=match;
  const parsed=new Date(Number(year),Number(month)-1,Number(day),Number(hour),Number(minute),0,0);
  return parsed.getFullYear()===Number(year)&&parsed.getMonth()===Number(month)-1&&parsed.getDate()===Number(day)&&parsed.getHours()===Number(hour)&&parsed.getMinutes()===Number(minute)?parsed:null;
};

export function BusinessFinance({businessId,accessToken}:{businessId:string;accessToken:string}) {
  const [contracts,setContracts]=useState<Contract[]>([]);
  const [charges,setCharges]=useState<Charge[]>([]);
  const [rules,setRules]=useState<Rule[]>([]);
  const [contractId,setContractId]=useState("");
  const [description,setDescription]=useState("");
  const [amount,setAmount]=useState("");
  const [chargeType,setChargeType]=useState("rental");
  const [lessor,setLessor]=useState("");
  const [platform,setPlatform]=useState("");
  const [validFrom,setValidFrom]=useState(formatLocalDateTime(new Date()));
  const [validUntil,setValidUntil]=useState("");
  const [reasons,setReasons]=useState<Record<string,string>>({});
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  const load=useCallback(async()=>{
    const [contractPayload,financePayload]=await Promise.all([
      businessApiRequest<{contracts:Contract[]}>("/api/core/contracts",{accessToken,businessId}),
      businessApiRequest<{charges:Charge[];rules:Rule[]}>("/api/core/charges",{accessToken,businessId}),
    ]);
    setContracts(contractPayload.contracts??[]);
    setCharges(financePayload.charges??[]);
    setRules(financePayload.rules??[]);
  },[accessToken,businessId]);

  useEffect(()=>{let active=true;setLoading(true);void load().catch(e=>{if(active)setError(e instanceof Error?e.message:"Não foi possível carregar o financeiro.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[load]);

  const totals=useMemo(()=>charges.reduce((v,c)=>({charged:v.charged+c.amount,confirmed:v.confirmed+c.paid_amount,pending:v.pending+c.pending_amount,open:v.open+c.outstanding_amount}),{charged:0,confirmed:0,pending:0,open:0}),[charges]);
  const currency=charges[0]?.currency_code??rules[0]?.currency_code??"MZN";

  async function action(path:string,body:unknown,method:"POST"|"PATCH"="POST") {
    setBusy(true);setError("");setNotice("");
    try { await businessApiRequest(path,{accessToken,businessId,method,body});await load();setNotice("Operação concluída.");return true; }
    catch(e){setError(e instanceof Error?e.message:"Não foi possível concluir a operação.");return false}
    finally{setBusy(false)}
  }

  async function createCharge(){
    if(!contractId||description.trim().length<3||!(Number(amount)>0)){setError("Seleccione o contrato e indique descrição e montante válidos.");return}
    const ok=await action("/api/core/charges",{contract_id:contractId,charge_type:chargeType,description:description.trim(),amount:Number(amount),due_at:null});
    if(ok){setDescription("");setAmount("")}
  }
  async function createRule(){
    const a=Number(lessor),b=Number(platform),from=parseLocalDateTime(validFrom),until=validUntil.trim()?parseLocalDateTime(validUntil):null;
    if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0||Math.round(a*100)+Math.round(b*100)!==10000||!from||(validUntil.trim()&&!until)||(until!==null&&until<=from)){setError("A repartição deve totalizar 100% e as datas devem ser válidas; a data final deve ser posterior à inicial.");return}
    const ok=await action("/api/core/distribution-rules",{lessor_share_bps:Math.round(a*100),platform_share_bps:Math.round(b*100),valid_from:from.toISOString(),valid_until:until===null?null:until.toISOString()});
    if(ok){setLessor("");setPlatform("");setValidUntil("");setValidFrom(formatLocalDateTime(new Date()))}
  }
  async function review(paymentId:string,status:"confirmed"|"rejected"){
    const reason=(reasons[paymentId]??"").trim();
    if(status==="rejected"&&reason.length<5){setError("Indique um motivo de rejeição com pelo menos 5 caracteres.");return}
    await action("/api/core/payments/"+paymentId,{status,...(status==="rejected"?{rejection_reason:reason}:{})},"PATCH");
  }

  return <View style={styles.card}>
    <Text style={styles.heading}>Financeiro</Text>
    <Text style={styles.muted}>Cobranças, comprovativos e repartição comercial. O pagamento é feito directamente ao locador; o RentFlow não recebe nem transfere fundos.</Text>
    {error?<Text accessibilityRole="alert" style={styles.error}>{error}</Text>:null}
    {notice?<Text accessibilityRole="status" style={styles.notice}>{notice}</Text>:null}
    {loading?<ActivityIndicator color="#C5A46D"/>:<>
      <View style={styles.stats}>
        {[["Cobrado",totals.charged],["Confirmado",totals.confirmed],["Em validação",totals.pending],["Por receber",totals.open]].map(([label,value])=><View key={String(label)} style={styles.stat}><Text style={styles.muted}>{label}</Text><Text style={styles.amount}>{money(Number(value),currency)}</Text></View>)}
      </View>
      <Text style={styles.section}>Nova cobrança</Text>
      {contracts.filter(c=>c.status==="issued").length===0?<Text style={styles.muted}>Não existem contratos emitidos disponíveis para cobrança.</Text>:contracts.filter(c=>c.status==="issued").map(c=><Pressable key={c.id} disabled={busy} onPress={()=>setContractId(c.id)} style={[styles.action,contractId===c.id&&styles.selected]}><Text style={styles.actionText}>{contractId===c.id?"✓ ":""}{c.contract_number}</Text></Pressable>)}
      <View style={styles.row}>{[["rental","Aluguer"],["extension","Extensão"],["additional","Encargo adicional"]].map(([value,label])=><Pressable key={value} disabled={busy} onPress={()=>setChargeType(value)} style={[styles.action,chargeType===value&&styles.selected]}><Text style={styles.actionText}>{label}</Text></Pressable>)}</View>
      <TextInput placeholder="Descrição da cobrança" value={description} onChangeText={setDescription} style={styles.input}/>
      <TextInput placeholder={"Montante ("+currency+")"} keyboardType="decimal-pad" value={amount} onChangeText={v=>setAmount(v.replace(",","."))} style={styles.input}/>
      <Pressable disabled={busy||!contractId||description.trim().length<3||!(Number(amount)>0)} onPress={()=>void createCharge()} style={[styles.button,(busy||!contractId||description.trim().length<3||!(Number(amount)>0))&&styles.disabled]}><Text style={styles.buttonText}>Criar cobrança</Text></Pressable>

      <Text style={styles.section}>Regra de distribuição</Text>
      <Text style={styles.muted}>A soma da parcela do locador e da comissão da plataforma deve ser 100%. Regras sobrepostas são recusadas.</Text>
      <View style={styles.row}><TextInput placeholder="Locador (%)" keyboardType="decimal-pad" value={lessor} onChangeText={v=>setLessor(v.replace(",","."))} style={[styles.input,{flex:1}]}/><TextInput placeholder="Plataforma (%)" keyboardType="decimal-pad" value={platform} onChangeText={v=>setPlatform(v.replace(",","."))} style={[styles.input,{flex:1}]}/></View>
      <TextInput placeholder="Válida desde (DD/MM/AAAA HH:mm)" value={validFrom} onChangeText={setValidFrom} style={styles.input} keyboardType="numbers-and-punctuation"/>
      <TextInput placeholder="Válida até (opcional, DD/MM/AAAA HH:mm)" value={validUntil} onChangeText={setValidUntil} style={styles.input} keyboardType="numbers-and-punctuation"/>
      <Pressable disabled={busy||Math.round(Number(lessor)*100)+Math.round(Number(platform)*100)!==10000} onPress={()=>void createRule()} style={[styles.button,(busy||Math.round(Number(lessor)*100)+Math.round(Number(platform)*100)!==10000)&&styles.disabled]}><Text style={styles.buttonText}>Guardar regra comercial</Text></Pressable>
      {rules.map(r=><Text key={r.id} style={styles.muted}>{r.lessor_share_bps/100}% locador · {r.platform_share_bps/100}% plataforma · desde {date(r.valid_from)}{r.valid_until?" · até "+date(r.valid_until):" · vigente"}</Text>)}

      <Text style={styles.section}>Cobranças e comprovativos ({charges.length})</Text>
      {charges.length===0?<Text style={styles.muted}>Ainda não existem cobranças neste negócio.</Text>:charges.map(charge=><View key={charge.id} style={styles.item}>
        <Text style={styles.name}>{charge.description}</Text>
        <Text style={styles.muted}>{contracts.find(contract=>contract.id===charge.contract_id)?.contract_number??"Contrato associado"} · {chargeLabels[charge.status]??"Estado em actualização"}</Text>
        <Text style={styles.amount}>{money(charge.amount,charge.currency_code)} · Saldo {money(charge.outstanding_amount,charge.currency_code)}</Text>
        {charge.payments.map(payment=><View key={payment.id} style={styles.payment}>
          <Text style={styles.muted}>{money(payment.amount,payment.currency_code)} · {paymentLabels[payment.status]??"Estado em actualização"} · {payment.provider_reference??"Sem referência"}</Text>
          {payment.proofs.map(proof=><Pressable key={proof.id} disabled={!proof.signed_url} onPress={()=>proof.signed_url&&void Linking.openURL(proof.signed_url!)} style={styles.action}><Text style={styles.actionText}>Abrir comprovativo</Text></Pressable>)}
          {(payment.status==="proof_submitted"||payment.status==="under_review")?<><TextInput placeholder="Motivo da rejeição (mín. 5 caracteres)" value={reasons[payment.id]??""} onChangeText={v=>setReasons(s=>({...s,[payment.id]:v}))} style={styles.input}/><View style={styles.row}><Pressable disabled={busy} onPress={()=>void review(payment.id,"confirmed")} style={styles.action}><Text style={styles.actionText}>Confirmar</Text></Pressable><Pressable disabled={busy||(reasons[payment.id]??"").trim().length<5} onPress={()=>void review(payment.id,"rejected")} style={styles.action}><Text style={styles.actionText}>Rejeitar</Text></Pressable></View></>:null}
          {payment.status==="confirmed"&&payment.distributions.length===0?<Pressable disabled={busy||rules.length===0} onPress={()=>void action("/api/core/payments/"+payment.id+"/distribution",{})} style={styles.action}><Text style={styles.actionText}>Calcular distribuição</Text></Pressable>:null}
          {payment.distributions.map(d=><Text key={d.beneficiary_type} style={styles.muted}>{d.beneficiary_type==="platform"?"Comissão da plataforma":"Parcela do locador"}: {money(d.amount,d.currency_code)}</Text>)}
        </View>)}
      </View>)}
    </>}
  </View>;
}

const styles=StyleSheet.create({
 card:{marginHorizontal:20,marginBottom:16,padding:20,borderRadius:18,backgroundColor:"#FFFFFF",gap:10,borderWidth:1,borderColor:"#E4E9EF"},
 heading:{color:"#142B45",fontSize:21,fontWeight:"700"},section:{color:"#142B45",fontWeight:"700",marginTop:10},name:{color:"#142B45",fontWeight:"700"},muted:{color:"#718093",fontSize:12,lineHeight:18},amount:{color:"#142B45",fontWeight:"700",fontSize:14},
 stats:{flexDirection:"row",flexWrap:"wrap",gap:8},stat:{minWidth:"46%",flexGrow:1,padding:10,borderRadius:9,backgroundColor:"#F7F8F9",gap:4},
 item:{borderWidth:1,borderColor:"#E2E8EF",borderRadius:10,padding:12,gap:7},payment:{paddingTop:8,borderTopWidth:1,borderTopColor:"#E2E8EF",gap:6},
 row:{flexDirection:"row",flexWrap:"wrap",gap:8},input:{borderWidth:1,borderColor:"#DCE3EA",borderRadius:9,padding:11,color:"#142B45",backgroundColor:"#FFFFFF"},
 action:{borderWidth:1,borderColor:"#C5A46D",borderRadius:8,padding:10},selected:{backgroundColor:"#F5EFE4",borderColor:"#142B45"},actionText:{color:"#142B45",fontWeight:"700",fontSize:12},
 button:{backgroundColor:"#142B45",padding:13,borderRadius:9,alignItems:"center"},buttonText:{color:"#FFFFFF",fontWeight:"700"},disabled:{opacity:0.45},error:{color:"#A33D3D",fontSize:12},notice:{color:"#27613D",fontSize:12}
});
