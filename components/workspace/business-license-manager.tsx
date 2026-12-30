"use client";
import {useCallback,useEffect,useState,type FormEvent} from "react";
type License={id:string;business_id:string;business_name:string;business_type:string;plan_code:string;status:string;valid_from:string;valid_until:string|null;internal_notes:string|null};
const planLabels:Record<string,string>={individual:"Individual",professional:"Professional",business:"Business"};
export function BusinessLicenseManager(){
 const [rows,setRows]=useState<License[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const [form,setForm]=useState({business_id:"",plan_code:"individual",status:"active",valid_from:new Date().toISOString().slice(0,10),valid_until:"",internal_notes:""});
 const load=useCallback(async()=>{
  const response=await fetch("/api/core/admin/business-licenses",{cache:"no-store"}),payload=await response.json();
  if(!response.ok)throw new Error(payload.error||"Não foi possível carregar licenças.");
  setRows(payload.licenses??[]);
 },[]);
 useEffect(()=>{void load().catch(cause=>setError(cause instanceof Error?cause.message:"Erro inesperado."));},[load]);
 async function submit(event:FormEvent){
  event.preventDefault();setBusy(true);setError("");setSuccess("");
  try{
   const response=await fetch("/api/core/admin/business-licenses",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,valid_until:form.valid_until||null,internal_notes:form.internal_notes||null})});
   const payload=await response.json();if(!response.ok)throw new Error(payload.error||"Não foi possível guardar a licença.");
   setSuccess("Licença registada e auditada.");setForm(value=>({...value,business_id:"",internal_notes:""}));await load();
  }catch(cause){setError(cause instanceof Error?cause.message:"Erro inesperado.");}finally{setBusy(false);}
 }
 return <section className="workspace-section">
  <div className="workspace-section-heading"><span className="workspace-card-kicker">LICENCIAMENTO · SUPER ADMIN</span><h2>Licenças empresariais</h2><p>Registo e gestão manual do plano atribuído a cada negócio. Não processa pagamentos nem aplica limites comerciais ainda não aprovados.</p></div>
  {error&&<p className="workspace-error" role="alert">{error}</p>}{success&&<p role="status">{success}</p>}
  <div className="workspace-grid">
   <article className="workspace-card"><h3>Atribuir ou actualizar licença</h3><form className="business-form" onSubmit={submit}>
    <label>ID do negócio<input required value={form.business_id} onChange={e=>setForm(v=>({...v,business_id:e.target.value.trim()}))} placeholder="UUID do negócio"/></label>
    <label>Plano<select value={form.plan_code} onChange={e=>setForm(v=>({...v,plan_code:e.target.value}))}><option value="individual">Individual</option><option value="professional">Professional</option><option value="business">Business</option></select></label>
    <label>Estado<select value={form.status} onChange={e=>setForm(v=>({...v,status:e.target.value}))}><option value="active">Activa</option><option value="suspended">Suspensa</option></select></label>
    <label>Válida desde<input required type="date" value={form.valid_from} onChange={e=>setForm(v=>({...v,valid_from:e.target.value}))}/></label>
    <label>Válida até (opcional)<input type="date" value={form.valid_until} onChange={e=>setForm(v=>({...v,valid_until:e.target.value}))}/></label>
    <label>Nota interna (opcional)<textarea maxLength={2000} value={form.internal_notes} onChange={e=>setForm(v=>({...v,internal_notes:e.target.value}))}/></label>
    <button className="auth-submit" disabled={busy}>{busy?"A guardar…":"Guardar licença"}</button>
   </form></article>
   <article className="workspace-card"><h3>Planos de referência</h3><ul><li><b>Individual</b> — proprietários particulares.</li><li><b>Professional</b> — pequenas empresas de rent-a-car.</li><li><b>Business</b> — operadores de maior dimensão.</li></ul><p>Preços, quotas e limites permanecem por aprovar. A licença é gerida manualmente e não activa cobrança automática.</p></article>
  </div>
  <article className="workspace-card" style={{marginTop:20}}><h3>Licenças registadas</h3>{rows.length===0?<p>Ainda não existem licenças atribuídas.</p>:<div className="table-wrap"><table><thead><tr><th>NEGÓCIO</th><th>TIPO</th><th>PLANO</th><th>ESTADO</th><th>VALIDADE</th><th>NOTA</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{row.business_name}<small className="subline">{row.business_id}</small></td><td>{row.business_type}</td><td>{planLabels[row.plan_code]??row.plan_code}</td><td>{row.status==="active"?"Activa":"Suspensa"}</td><td>{row.valid_from} — {row.valid_until??"Sem termo"}</td><td>{row.internal_notes??"—"}</td></tr>)}</tbody></table></div>}</article>
 </section>;
}
