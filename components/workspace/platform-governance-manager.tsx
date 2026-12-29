"use client";

import { useCallback, useEffect, useState } from "react";

type Rule = { id:string; currency_code:string; lessor_share_bps:number; platform_share_bps:number; valid_from:string; valid_until:string|null };
type AuditEntry = { id:number; actor_user_id:string; action:string; entity_type:string; entity_id:string; before_data:unknown; after_data:unknown; occurred_at:string };
type Template = { id:string; name:string; description:string|null; status:string; current_version:number|null; rental_contract_template_versions?:{id:string;version_number:number;title:string;published_at:string}[] };
const dateFormat = new Intl.DateTimeFormat("pt-MZ",{dateStyle:"medium"});
function localDateTimeValue(date:Date){
 const pad=(value:number)=>String(value).padStart(2,"0");
 return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function PlatformGovernanceManager(){
 const [rules,setRules]=useState<Rule[]>([]);
 const [templates,setTemplates]=useState<Template[]>([]);
 const [audit,setAudit]=useState<AuditEntry[]>([]);
 const [currency,setCurrency]=useState("MZN");
 // Initial commercial policy: 80% lessor / 20% RentFlow. Super Admin may change it here.
 const [lessor,setLessor]=useState("80");
 const [platform,setPlatform]=useState("20");
 const [validFrom,setValidFrom]=useState("");
 const [validUntil,setValidUntil]=useState("");
 const [name,setName]=useState("");
 const [description,setDescription]=useState("");
 const [selected,setSelected]=useState("");
 const [title,setTitle]=useState("");
 const [body,setBody]=useState("");
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [error,setError]=useState(""),[notice,setNotice]=useState("");
 const request=async(url:string,init?:RequestInit)=>{
  const response=await fetch(url,{...init,cache:"no-store"});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(payload.error||"Não foi possível concluir a operação.");
  return payload;
 };
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const [r,t,a]=await Promise.all([request("/api/core/admin/platform-distribution-rules"),request("/api/core/admin/contract-templates"),request("/api/core/admin/governance-audit?limit=100")]);
   setRules(r.rules??[]);setTemplates(t.templates??[]);setAudit(a.entries??[]);
  }catch(e){setError(e instanceof Error?e.message:"Falha ao carregar governação.");}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{
  void load();
  // Pre-fill the effective date with the current browser-local time. This
  // avoids a hidden mandatory field leaving the 80/20 policy impossible to submit.
  setValidFrom(current=>current||localDateTimeValue(new Date()));
 },[load]);
 async function run(action:()=>Promise<void>){
  setBusy(true);setError("");setNotice("");
  try{await action();await load();}
  catch(e){setError(e instanceof Error?e.message:"Falha na operação.");}
  finally{setBusy(false);}
 }
 async function saveRule(){
  await run(async()=>{
   await request("/api/core/admin/platform-distribution-rules",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    currency_code:currency,lessor_share_bps:Math.round(Number(lessor)*100),platform_share_bps:Math.round(Number(platform)*100),
    valid_from:new Date(validFrom).toISOString(),valid_until:validUntil?new Date(validUntil).toISOString():null
   })});
   setLessor("");setPlatform("");setValidFrom("");setValidUntil("");setNotice("Política global registada.");
  });
 }
 async function createTemplate(){
  await run(async()=>{
   const p=await request("/api/core/admin/contract-templates",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,description})});
   setSelected(p.id);setName("");setDescription("");setNotice("Modelo oficial criado em rascunho. Publique uma versão para disponibilização.");
  });
 }
 async function publishTemplate(){
  if(!selected)return;
  await run(async()=>{
   await request("/api/core/admin/contract-templates/"+selected+"/publish",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,body})});
   setTitle("");setBody("");setNotice("Versão oficial publicada.");
  });
 }
 return <section className="contract-workspace">
  {error&&<p className="workspace-error" role="alert">{error}</p>}
  {notice&&<p className="contract-success" role="status">{notice}</p>}
  <article className="workspace-card">
   <span className="workspace-card-kicker">GOVERNAÇÃO COMERCIAL GLOBAL</span><h2>Comissão da plataforma</h2>
   <p>Defina a política oficial por moeda e período. Os negócios apenas consultam a regra em vigor; não podem criar, editar ou substituir percentagens.</p>
   <div className="template-publish-grid">
    <label>Moeda<select value={currency} onChange={e=>setCurrency(e.target.value)}><option value="MZN">MZN</option><option value="USD">USD</option><option value="ZAR">ZAR</option><option value="EUR">EUR</option></select></label>
    <label>Parcela do locador (%)<input type="number" min="0" max="100" step="0.01" value={lessor} onChange={e=>setLessor(e.target.value)}/></label>
    <label>Comissão RentFlow (%)<input type="number" min="0" max="100" step="0.01" value={platform} onChange={e=>setPlatform(e.target.value)}/></label>
    <label>Válida desde<input type="datetime-local" required value={validFrom} onChange={e=>setValidFrom(e.target.value)}/><small>Preenchida automaticamente com a data e hora locais; pode ajustar antes de publicar.</small></label>
    <label>Válida até (opcional)<input type="datetime-local" min={validFrom} value={validUntil} onChange={e=>setValidUntil(e.target.value)}/></label>
    <button className="auth-submit" type="button" disabled={busy||loading||!validFrom||!lessor||!platform||Math.round(Number(lessor)*100)+Math.round(Number(platform)*100)!==10000||(validUntil!==""&&new Date(validUntil)<=new Date(validFrom))} onClick={()=>void saveRule()}>Publicar política global</button>
   </div>
   <h3>Histórico de políticas</h3>
   {loading?<p>A carregar…</p>:rules.length===0?<p>Ainda não existem políticas globais publicadas.</p>:<div className="table-wrap"><table><thead><tr><th>MOEDA</th><th>LOCADOR</th><th>RENTFLOW</th><th>VALIDADE</th></tr></thead><tbody>{rules.map(r=><tr key={r.id}><td>{r.currency_code}</td><td>{r.lessor_share_bps/100}%</td><td>{r.platform_share_bps/100}%</td><td>{dateFormat.format(new Date(r.valid_from))}{r.valid_until?" — "+dateFormat.format(new Date(r.valid_until)):" — sem termo"}</td></tr>)}</tbody></table></div>}
  </article>
  <article className="workspace-card">
   <span className="workspace-card-kicker">BIBLIOTECA OFICIAL</span><h2>Modelos de contrato RentFlow</h2>
   <p>O RentFlow publica e versiona os modelos oficiais. Os locadores seleccionam uma versão e os dados da reserva são incorporados na emissão. O texto-base não é editável pelos negócios.</p>
   <div className="template-publish-grid">
    <label>Nome do modelo<input value={name} maxLength={120} onChange={e=>setName(e.target.value)} placeholder="Contrato de aluguer standard"/></label>
    <label>Descrição<input value={description} maxLength={1000} onChange={e=>setDescription(e.target.value)}/></label>
    <button className="auth-submit" type="button" disabled={busy||loading||name.trim().length<2} onClick={()=>void createTemplate()}>Criar modelo oficial</button>
    <label>Modelo a publicar<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Seleccione um modelo</option>{templates.map(t=><option key={t.id} value={t.id}>{t.name} · v{t.current_version??0}</option>)}</select></label>
    <label>Título da versão<input value={title} maxLength={180} onChange={e=>setTitle(e.target.value)}/></label>
    <label className="template-body-field">Texto oficial aprovado<textarea rows={10} maxLength={30000} value={body} onChange={e=>setBody(e.target.value)} placeholder="Introduza o texto aprovado após revisão jurídica."/></label>
    <button className="secondary-button" type="button" disabled={busy||loading||!selected||title.trim().length<2||!body.trim()} onClick={()=>void publishTemplate()}>Publicar nova versão</button>
   </div>
   <h3>Modelos e versões</h3>
   {templates.length===0?<p>Ainda não existem modelos oficiais.</p>:<div className="table-wrap"><table><thead><tr><th>MODELO</th><th>ESTADO</th><th>VERSÕES</th></tr></thead><tbody>{templates.map(t=><tr key={t.id}><td><b>{t.name}</b><small>{t.description??"—"}</small></td><td>{t.status==="active"?"Activo":"Rascunho"}</td><td>{(t.rental_contract_template_versions??[]).map(v=>"v"+v.version_number+" · "+v.title).join("; ")||"Sem versões publicadas"}</td></tr>)}</tbody></table></div>}
  </article>
  <article className="workspace-card">
   <span className="workspace-card-kicker">TRILHO DE AUDITORIA PRIVADO</span><h2>Histórico de governação</h2>
   <p>Registos cronológicos de criação e publicação de políticas e modelos oficiais. Esta consulta está disponível exclusivamente ao Super Admin; os dados de origem e as alterações ficam preservados para rastreabilidade.</p>
   {loading?<p>A carregar auditoria…</p>:audit.length===0?<p>Ainda não existem operações de governação registadas.</p>:<div className="table-wrap"><table><thead><tr><th>DATA</th><th>ACTOR</th><th>OPERAÇÃO</th><th>ENTIDADE</th><th>ANTES / DEPOIS</th></tr></thead><tbody>{audit.map(entry=><tr key={entry.id}><td>{new Intl.DateTimeFormat("pt-MZ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(entry.occurred_at))}</td><td><code>{entry.actor_user_id}</code></td><td>{entry.action}</td><td><span>{entry.entity_type}</span><small><code>{entry.entity_id}</code></small></td><td><details><summary>Consultar alterações</summary><p><b>Antes</b></p><pre>{JSON.stringify(entry.before_data,null,2)??"—"}</pre><p><b>Depois</b></p><pre>{JSON.stringify(entry.after_data,null,2)??"—"}</pre></details></td></tr>)}</tbody></table></div>}
  </article>
 </section>;
}
