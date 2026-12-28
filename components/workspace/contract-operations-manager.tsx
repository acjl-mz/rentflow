"use client";

import { useCallback, useEffect, useState } from "react";
import { ContractVerificationQr } from "@/components/rental/contract-verification-qr";

type Contract = { id:string; contract_number:string; status:string };
type Evidence = { id:string; caption:string|null; media_type:string; uploaded_at:string };
type Review = { id:string; reason:string; deadline_at:string; status:string; requested_at?:string; resolution?:string|null; resolved_at?:string|null };
type Revision = { id:string; revision_number:number; odometer_km:number; fuel_percent:number; checklist:Record<string,unknown>; notes:string|null; revision_reason:string; changed_at:string };
type Inspection = { id:string; inspection_type:"handover"|"return"; status:string; odometer_km:number; fuel_percent:number; checklist:Record<string,unknown>; notes:string|null; recorded_at:string; rental_inspection_evidence?:Evidence[]; rental_inspection_reviews?:Review[]; rental_inspection_revisions?:Revision[] };
type Protection = { id:string; required:boolean; amount:number|null; currency_code:string; terms:string|null; customer_acknowledged_at:string|null; disposition:"not_applicable"|"pending"|"returned"|"applied"|"retained"|"disputed"; disposition_amount:number|null; disposition_note:string|null; updated_at:string };
type Incident = { id:string; contract_id:string; inspection_id:string|null; category:"damage"|"accident"|"theft"|"late_return"|"traffic_fine"|"mechanical"|"documentation"|"other"; severity:"low"|"medium"|"high"|"critical"; status:string; title:string; description:string; occurred_at:string; resolution:string|null; resolved_at:string|null };
const dateFormat = new Intl.DateTimeFormat("pt-MZ",{dateStyle:"medium",timeStyle:"short"});
const incidentCategoryLabels:Record<Incident["category"],string>={damage:"Danos",accident:"Acidente",theft:"Furto",late_return:"Atraso na devolução",traffic_fine:"Multa de trânsito",mechanical:"Avaria mecânica",documentation:"Documentação",other:"Outra"};
const incidentSeverityLabels:Record<Incident["severity"],string>={low:"Baixa",medium:"Média",high:"Alta",critical:"Crítica"};
const protectionDispositionLabels:Record<Protection["disposition"],string>={not_applicable:"Não aplicável",pending:"Pendente",returned:"Devolvida",applied:"Aplicada",retained:"Retida",disputed:"Contestada"};

export function ContractOperationsManager(){
 const [contracts,setContracts]=useState<Contract[]>([]);
 const [selected,setSelected]=useState("");
 const [inspections,setInspections]=useState<Inspection[]>([]);
 const [protection,setProtection]=useState<Protection|null>(null);
 const [incidents,setIncidents]=useState<Incident[]>([]);
 const [type,setType]=useState<"handover"|"return">("handover");
 const [odometer,setOdometer]=useState("");
 const [fuel,setFuel]=useState("100");
 const [checklist,setChecklist]=useState("Pneus: OK\nCarroçaria: OK\nInterior: OK\nAcessórios: OK");
 const [notes,setNotes]=useState("");
 const [file,setFile]=useState<File|null>(null);
 const [caption,setCaption]=useState("");
 const [resolution,setResolution]=useState<Record<string,string>>({});
 const [revisionOdometer,setRevisionOdometer]=useState<Record<string,string>>({});
 const [revisionFuel,setRevisionFuel]=useState<Record<string,string>>({});
 const [revisionChecklist,setRevisionChecklist]=useState<Record<string,string>>({});
 const [revisionNotes,setRevisionNotes]=useState<Record<string,string>>({});
 const [shareUrl,setShareUrl]=useState("");
 const [verificationUrl,setVerificationUrl]=useState("");
 const [protectionRequired,setProtectionRequired]=useState(false);
 const [protectionAmount,setProtectionAmount]=useState("");
 const [protectionTerms,setProtectionTerms]=useState("");
 const [incidentInspectionId,setIncidentInspectionId]=useState("");
 const [incidentCategory,setIncidentCategory]=useState<Incident["category"]>("other");
 const [incidentSeverity,setIncidentSeverity]=useState<Incident["severity"]>("medium");
 const [incidentTitle,setIncidentTitle]=useState("");
 const [incidentDescription,setIncidentDescription]=useState("");
 const [incidentResolution,setIncidentResolution]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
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
   const p=await request("/api/core/contracts");
   const rows=(p.contracts??[]) as Contract[];setContracts(rows);
   const active=selected&&rows.some(c=>c.id===selected)?selected:(rows.find(c=>c.status==="issued")?.id??"");
   if(active!==selected){setSelected(active);return;}
   if(active){
    // Load the inspection/review history first: it is the critical M3 workflow
    // and must not remain hidden behind slower, unrelated protection/incident calls.
    const inspectionResult=await request("/api/core/contracts/"+active+"/inspections");
    setInspections(inspectionResult.inspections??[]);
    setLoading(false);
    const [protectionResult,incidentResult]=await Promise.all([
     request("/api/core/contracts/"+active+"/protection"),
     request("/api/core/incidents?contract_id="+encodeURIComponent(active))
    ]);
    const savedProtection=(protectionResult.protection??null) as Protection|null;
    setProtection(savedProtection);
    setProtectionRequired(savedProtection?.required??false);
    setProtectionAmount(savedProtection?.amount===null||savedProtection?.amount===undefined?"":String(savedProtection.amount));
    setProtectionTerms(savedProtection?.terms??"");
    setIncidents((incidentResult.incidents??[]) as Incident[]);
   } else {setInspections([]);setProtection(null);setIncidents([]);}
  }catch(e){setError(e instanceof Error?e.message:"Falha ao carregar operações.");}
  finally{setLoading(false);}
 },[selected]);
 useEffect(()=>{void load();},[load]);
 async function run(action:()=>Promise<void>){
  setBusy(true);setError("");setNotice("");
  try{await action();}catch(e){setError(e instanceof Error?e.message:"Falha na operação.");}
  finally{setBusy(false);}
 }
 async function createInspection(){
  if(!selected)return;
  const parsed:Record<string,unknown>={};
  for(const line of checklist.split("\n")){const i=line.indexOf(":");if(i>0)parsed[line.slice(0,i).trim()]=line.slice(i+1).trim();}
  await run(async()=>{await request("/api/core/contracts/"+selected+"/inspections",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,odometer_km:Number(odometer),fuel_percent:Number(fuel),checklist:parsed,notes})});setNotice("Registo de "+(type==="handover"?"entrega":"devolução")+" guardado.");setNotes("");await load();});
 }
 async function share(){if(!selected)return;await run(async()=>{const p=await request("/api/core/contracts/"+selected+"/access-link",{method:"POST"});setShareUrl(p.url);setNotice("Ligação temporária criada para partilha pelo locador.");});}
 async function revokeShare(){if(!selected)return;await run(async()=>{const p=await request("/api/core/contracts/"+selected+"/access-link",{method:"DELETE"});setShareUrl("");setNotice(String(p.revoked)+" ligação(ões) activa(s) revogada(s).");});}
 async function issueVerification(){if(!selected)return;await run(async()=>{const p=await request("/api/core/contracts/"+selected+"/verification",{method:"POST"});setVerificationUrl(p.url);setNotice("Verificação QR emitida. O endereço contém um token privado; partilhe apenas com quem precisa de verificar o registo.");});}
 async function revokeVerification(){if(!selected)return;await run(async()=>{const p=await request("/api/core/contracts/"+selected+"/verification",{method:"DELETE"});setVerificationUrl("");setNotice(p.revoked?"Certificado QR revogado.":"Não existia certificado QR activo.");});}
 async function upload(id:string){
  if(!file)return;
  await run(async()=>{const form=new FormData();form.set("file",file);form.set("caption",caption);await request("/api/core/inspections/"+id+"/evidence",{method:"POST",body:form});setFile(null);setCaption("");setNotice("Evidência guardada no arquivo privado.");await load();});
 }
 async function finalize(id:string){
  const inspection=inspections.find(x=>x.id===id);if(!inspection)return;
  await run(async()=>{let checklistValue:Record<string,unknown>;
  try{checklistValue=JSON.parse(revisionChecklist[id]??JSON.stringify(inspection.checklist??{}));if(!checklistValue||typeof checklistValue!=="object"||Array.isArray(checklistValue))throw new Error("invalid");}catch{throw new Error("A checklist final deve ser um objecto JSON válido.");}
  await request("/api/core/inspections/"+id+"/finalize",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({odometer_km:Number(revisionOdometer[id]??inspection.odometer_km),fuel_percent:Number(revisionFuel[id]??inspection.fuel_percent),checklist:checklistValue,notes:revisionNotes[id]??inspection.notes??"",resolution:resolution[id]??""})});setNotice("Revisão final registada como nova versão, mantendo o registo original.");await load();});
 }
 async function saveProtection(){
  if(!selected)return;
  await run(async()=>{await request("/api/core/contracts/"+selected+"/protection",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({required:protectionRequired,amount:protectionRequired?Number(protectionAmount):null,terms:protectionTerms})});setNotice("Condições de garantia guardadas. O RentFlow não movimenta fundos.");await load();});
 }
 async function updateIncident(id:string,status:"open"|"under_review"|"resolved"|"closed"){
  await run(async()=>{await request("/api/core/incidents/"+id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status,resolution:incidentResolution[id]??""})});setIncidentResolution(v=>({...v,[id]:""}));setNotice(status==="resolved"?"Ocorrência marcada como resolvida.":status==="closed"?"Ocorrência encerrada.":status==="under_review"?"Ocorrência colocada em análise.":"Ocorrência reaberta.");await load();});
 }
 async function createIncident(){
  if(!selected)return;
  await run(async()=>{await request("/api/core/incidents",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contract_id:selected,inspection_id:incidentInspectionId||null,category:incidentCategory,severity:incidentSeverity,title:incidentTitle.trim(),description:incidentDescription.trim(),occurred_at:new Date().toISOString()})});setIncidentTitle("");setIncidentDescription("");setIncidentInspectionId("");setNotice("Ocorrência registada e associada ao histórico do contrato.");await load();});
 }
 return <section className="contract-workspace">
  <article className="workspace-card">
   <span className="workspace-card-kicker">OPERAÇÕES DE ALUGUER · M3</span><h2>Entrega, devolução e acompanhamento</h2>
   <p>Registe o estado da viatura, disponibilize a consulta ao locatário e acompanhe pedidos de revisão.</p>
   {error&&<p className="workspace-error" role="alert">{error}</p>}{notice&&<p className="contract-success" role="status">{notice}</p>}
   <label>Contrato emitido<select value={selected} onChange={e=>{setSelected(e.target.value);setVerificationUrl("");}}><option value="">Seleccione um contrato</option>{contracts.filter(c=>c.status==="issued").map(c=><option key={c.id} value={c.id}>{c.contract_number}</option>)}</select></label>
   {selected&&<div className="template-publish-grid">
    <label>Tipo de registo<select value={type} onChange={e=>setType(e.target.value as "handover"|"return")}><option value="handover">Entrega ao locatário</option><option value="return">Devolução da viatura</option></select></label>
    <label>Quilometragem (km)<input type="number" min="0" step="1" value={odometer} onChange={e=>setOdometer(e.target.value)}/></label>
    <label>Combustível (%)<input type="number" min="0" max="100" step="1" value={fuel} onChange={e=>setFuel(e.target.value)}/></label>
    <label className="template-body-field">Checklist (um item por linha: item: estado)<textarea rows={4} value={checklist} onChange={e=>setChecklist(e.target.value)}/></label>
    <label className="template-body-field">Observações<textarea rows={3} maxLength={5000} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
    <button className="auth-submit" disabled={busy||!odometer||!Number.isInteger(Number(odometer))||Number(odometer)<0} onClick={()=>void createInspection()}>Guardar registo</button>
    <button className="secondary-button" disabled={busy} onClick={()=>void share()}>Criar ligação para o locatário</button>
   </div>}
   {shareUrl&&<p className="contract-success">Ligação temporária: <a href={shareUrl} target="_blank" rel="noreferrer">{shareUrl}</a> <button className="secondary-button" type="button" onClick={()=>void navigator.clipboard.writeText(shareUrl)}>Copiar</button></p>}{selected&&<button className="secondary-button" type="button" disabled={busy} onClick={()=>void revokeShare()}>Revogar ligações do locatário</button>}
   {selected&&<div className="template-publish-grid"><button className="secondary-button" type="button" disabled={busy} onClick={()=>void issueVerification()}>Emitir QR de verificação</button><button className="secondary-button" type="button" disabled={busy} onClick={()=>void revokeVerification()}>Revogar QR</button></div>}
   {verificationUrl&&<p className="contract-success">Página de verificação: <a href={verificationUrl} target="_blank" rel="noreferrer">{verificationUrl}</a> <button className="secondary-button" type="button" onClick={()=>void navigator.clipboard.writeText(verificationUrl)}>Copiar ligação</button></p>}
    {verificationUrl&&<ContractVerificationQr url={verificationUrl}/>}
   <p className="contract-legal-note">O QR confirma apenas a autenticidade e o estado de um registo RentFlow. Não comprova propriedade, licenciamento, seguro ou inexistência de ónus.</p>
  </article>
  {selected&&<article className="workspace-card">
   <span className="workspace-card-kicker">REGISTOS E EVIDÊNCIAS</span><h2>Histórico de entrega e devolução</h2>
   {loading?<p>A carregar registos…</p>:inspections.length===0?<p>Ainda não existem inspecções para este contrato.</p>:inspections.map(item=><div key={item.id} className="workspace-card" style={{marginTop:12}}>
    <b>{item.inspection_type==="handover"?"Entrega":"Devolução"} · {dateFormat.format(new Date(item.recorded_at))}</b>
    <p>Estado: {item.status} · {item.odometer_km.toLocaleString("pt-MZ")} km · Combustível {item.fuel_percent}%</p>
    {item.notes&&<p>{item.notes}</p>}
    <div><b>Checklist registada</b><ul>{Object.entries(item.checklist??{}).map(([label,value])=><li key={label}>{label}: {String(value)}</li>)}</ul></div>
    {(item.rental_inspection_revisions??[]).length>0&&<details><summary>Histórico de alterações ({item.rental_inspection_revisions?.length})</summary>{(item.rental_inspection_revisions??[]).slice().sort((a,b)=>a.revision_number-b.revision_number).map(revision=><div key={revision.id} className="workspace-card" style={{marginTop:8}}><b>Versão {revision.revision_number} · {dateFormat.format(new Date(revision.changed_at))}</b><p>{revision.odometer_km.toLocaleString("pt-MZ")} km · Combustível {revision.fuel_percent}%</p><p>Justificação: {revision.revision_reason}</p>{revision.notes&&<p>{revision.notes}</p>}<ul>{Object.entries(revision.checklist??{}).map(([label,value])=><li key={label}>{label}: {String(value)}</li>)}</ul></div>)}</details>}
    {(item.rental_inspection_reviews??[]).map(review=><p key={review.id}>Pedido de revisão · {review.status} · Prazo: {dateFormat.format(new Date(review.deadline_at))}{review.resolution?" · Resolução: "+review.resolution:""}</p>)}
    {(item.rental_inspection_evidence??[]).map(ev=><p key={ev.id}><button className="text-button" onClick={()=>void run(async()=>{const p=await request("/api/core/inspections/"+item.id+"/evidence/"+ev.id);window.open(p.url,"_blank","noopener,noreferrer");})}>Abrir evidência · {ev.caption??ev.media_type}</button></p>)}
    <div className="template-publish-grid"><label>Adicionar evidência<input type="file" accept="image/jpeg,image/png,application/pdf" onChange={e=>setFile(e.target.files?.[0]??null)}/></label><label>Legenda<input value={caption} onChange={e=>setCaption(e.target.value)} maxLength={500}/></label><button className="secondary-button" disabled={busy||!file} onClick={()=>void upload(item.id)}>Enviar evidência</button></div>
    {(item.rental_inspection_reviews??[]).filter(r=>r.status==="open").map(review=><div key={review.id}><p><b>Pedido de revisão:</b> {review.reason}</p><p>Prazo: {dateFormat.format(new Date(review.deadline_at))}</p><label>Quilometragem final (km)<input type="number" min="0" value={revisionOdometer[item.id]??String(item.odometer_km)} onChange={e=>setRevisionOdometer(v=>({...v,[item.id]:e.target.value}))}/></label>
    <label>Combustível final (%)<input type="number" min="0" max="100" value={revisionFuel[item.id]??String(item.fuel_percent)} onChange={e=>setRevisionFuel(v=>({...v,[item.id]:e.target.value}))}/></label>
    <label>Checklist final (JSON)<textarea rows={4} value={revisionChecklist[item.id]??JSON.stringify(item.checklist??{},null,2)} onChange={e=>setRevisionChecklist(v=>({...v,[item.id]:e.target.value}))}/></label>
    <label>Observações finais<textarea rows={2} value={revisionNotes[item.id]??item.notes??""} onChange={e=>setRevisionNotes(v=>({...v,[item.id]:e.target.value}))}/></label>
    <label>Fundamento/justificação da actualização<textarea rows={3} value={resolution[item.id]??""} onChange={e=>setResolution(v=>({...v,[item.id]:e.target.value}))}/></label><button className="secondary-button" disabled={busy||(resolution[item.id]??"").trim().length<5||!Number.isInteger(Number(revisionOdometer[item.id]??item.odometer_km))||Number(revisionOdometer[item.id]??item.odometer_km)<0||!Number.isInteger(Number(revisionFuel[item.id]??item.fuel_percent))||Number(revisionFuel[item.id]??item.fuel_percent)<0||Number(revisionFuel[item.id]??item.fuel_percent)>100} onClick={()=>void finalize(item.id)}>Registar estado final</button></div>)}
   </div>)}
  </article>}
  {selected&&<article className="workspace-card">
   <span className="workspace-card-kicker">PROTECÇÃO E OCORRÊNCIAS</span><h2>Garantia opcional</h2>
   {protection?<p>Configuração actual: {protection.required?"Obrigatória":"Não exigida"}{protection.amount!==null? " · "+Number(protection.amount).toLocaleString("pt-MZ")+" "+protection.currency_code:""} · Estado: {protectionDispositionLabels[protection.disposition]}</p>:<p>Ainda não foi configurada uma garantia para este contrato.</p>}
   {protection?.customer_acknowledged_at&&<p>Reconhecimento registado em {dateFormat.format(new Date(protection.customer_acknowledged_at))}.</p>}
   {protection?.disposition_note&&<p>Nota de liquidação: {protection.disposition_note}</p>}
   <label><input type="checkbox" checked={protectionRequired} onChange={e=>setProtectionRequired(e.target.checked)}/> Exigir garantia/caução neste contrato</label>
   {protectionRequired&&<label>Valor (MZN)<input type="number" min="0" step="0.01" value={protectionAmount} onChange={e=>setProtectionAmount(e.target.value)}/></label>}
   <label>Condições informativas<textarea rows={3} maxLength={5000} value={protectionTerms} onChange={e=>setProtectionTerms(e.target.value)}/></label>
   <button className="secondary-button" disabled={busy||(protectionRequired&&(!protectionAmount||Number(protectionAmount)<0))} onClick={()=>void saveProtection()}>Guardar garantia</button>
   <hr/><h3>Registar ocorrência</h3>
   <label>Associar a registo de entrega/devolução (opcional)<select value={incidentInspectionId} onChange={e=>setIncidentInspectionId(e.target.value)}><option value="">Sem associação</option>{inspections.map(i=><option key={i.id} value={i.id}>{i.inspection_type==="handover"?"Entrega":"Devolução"} · {dateFormat.format(new Date(i.recorded_at))}</option>)}</select></label>
   <label>Categoria<select value={incidentCategory} onChange={e=>setIncidentCategory(e.target.value as Incident["category"])}><option value="damage">Danos</option><option value="accident">Acidente</option><option value="theft">Furto</option><option value="late_return">Atraso na devolução</option><option value="traffic_fine">Multa de trânsito</option><option value="mechanical">Avaria mecânica</option><option value="documentation">Documentação</option><option value="other">Outra</option></select></label>
   <label>Gravidade<select value={incidentSeverity} onChange={e=>setIncidentSeverity(e.target.value as Incident["severity"])}><option value="low">Baixa</option><option value="medium">Média</option><option value="high">Alta</option><option value="critical">Crítica</option></select></label>
   <label>Título<input value={incidentTitle} onChange={e=>setIncidentTitle(e.target.value)} maxLength={180}/></label>
   <label>Descrição<textarea value={incidentDescription} onChange={e=>setIncidentDescription(e.target.value)} maxLength={5000}/></label>
   <button className="secondary-button" disabled={busy||incidentTitle.trim().length<3||incidentDescription.trim().length<5} onClick={()=>void createIncident()}>Registar ocorrência</button>
   <h3>Histórico de ocorrências</h3>
   {incidents.length===0?<p>Não existem ocorrências registadas neste contrato.</p>:incidents.map(item=><div key={item.id} className="workspace-card" style={{marginTop:10}}>
    <b>{item.title}</b><p>{dateFormat.format(new Date(item.occurred_at))} · {incidentCategoryLabels[item.category]} · Gravidade {incidentSeverityLabels[item.severity]} · Estado {item.status}</p>
    <p>{item.description}</p>{item.resolution&&<p>Resolução: {item.resolution}</p>}
    {item.status!=="closed"&&<div className="template-publish-grid">
     <label>Nota de resolução / acompanhamento<textarea rows={2} maxLength={5000} value={incidentResolution[item.id]??""} onChange={e=>setIncidentResolution(v=>({...v,[item.id]:e.target.value}))} placeholder="Descreva a acção tomada ou o estado da ocorrência."/></label>
     {item.status==="open"&&<button className="secondary-button" disabled={busy} onClick={()=>void updateIncident(item.id,"under_review")}>Colocar em análise</button>}
     {item.status==="under_review"&&<button className="secondary-button" disabled={busy} onClick={()=>void updateIncident(item.id,"open")}>Reabrir análise</button>}
     {(item.status==="open"||item.status==="under_review")&&<button className="auth-submit" disabled={busy||(incidentResolution[item.id]??"").trim().length<5} onClick={()=>void updateIncident(item.id,"resolved")}>Marcar como resolvida</button>}
     {item.status==="resolved"&&<button className="secondary-button" disabled={busy} onClick={()=>void updateIncident(item.id,"under_review")}>Reabrir ocorrência</button>}
     {item.status==="resolved"&&<button className="secondary-button" disabled={busy||(incidentResolution[item.id]??"").trim().length<5} onClick={()=>void updateIncident(item.id,"closed")}>Encerrar definitivamente</button>}
    </div>}
   </div>)}
  </article>}
 </section>;
}
