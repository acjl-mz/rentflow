"use client";
import {useCallback,useEffect,useState,type FormEvent} from "react";
type Vehicle={id:string;registration_number:string;make:string;model:string};
type Expense={id:string;vehicle_id:string|null;category:string;description:string;amount:number;currency_code:string;expense_date:string;reference:string|null;vehicles:Vehicle|null};
type Summary={count:number;total:number;currency_code:string;by_category:{category:string;total:number}[]};
const labels:Record<string,string>={fuel:"Combustível",maintenance:"Manutenção",insurance:"Seguro",licensing:"Licenciamento",cleaning:"Limpeza",tolls:"Portagens",parking:"Estacionamento",staff:"Pessoal",other:"Outros"};
const today=new Date().toISOString().slice(0,10);
export function ExpenseManager(){
 const [rows,setRows]=useState<Expense[]>([]),[vehicles,setVehicles]=useState<Vehicle[]>([]),[summary,setSummary]=useState<Summary|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [form,setForm]=useState({vehicle_id:"",category:"fuel",description:"",amount:"",expense_date:today,reference:""});
 const load=useCallback(async()=>{const [e,v]=await Promise.all([fetch("/api/core/expenses",{cache:"no-store"}),fetch("/api/core/vehicles",{cache:"no-store"})]);const [ej,vj]=await Promise.all([e.json(),v.json()]);if(!e.ok)throw new Error(ej.error||"Falha ao carregar despesas.");if(!v.ok)throw new Error(vj.error||"Falha ao carregar frota.");setRows(ej.expenses??[]);setSummary(ej.summary??null);setVehicles(vj.vehicles??[]);},[]);
 useEffect(()=>{void load().catch(e=>setError(e instanceof Error?e.message:"Erro inesperado."));},[load]);
 async function submit(event:FormEvent){event.preventDefault();setBusy(true);setError("");try{const response=await fetch("/api/core/expenses",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,vehicle_id:form.vehicle_id||null,amount:Number(form.amount),reference:form.reference||null})});const payload=await response.json();if(!response.ok)throw new Error(payload.error||"Não foi possível registar a despesa.");setForm({vehicle_id:"",category:"fuel",description:"",amount:"",expense_date:today,reference:""});await load();}catch(e){setError(e instanceof Error?e.message:"Erro inesperado.");}finally{setBusy(false);}}
 const money=(n:number,currency=summary?.currency_code??"MZN")=>new Intl.NumberFormat("pt-MZ",{style:"currency",currency,maximumFractionDigits:2}).format(n);
 return <main className="workspace-home"><div className="workspace-intro"><span className="auth-eyebrow">RENTFLOW BUSINESS · CONTROLO FINANCEIRO</span><h1>Despesas</h1><p>Registo e acompanhamento de custos operacionais do negócio e da frota.</p></div>
 {error&&<p className="workspace-error" role="alert">{error}</p>}
 <section className="workspace-grid"><article className="workspace-card workspace-primary"><span className="workspace-card-kicker">POSIÇÃO DO PERÍODO CONSULTADO</span><h2>{summary?money(summary.total):"A carregar…"}</h2><p>{summary?.count??0} despesas registadas · valores associados ao negócio activo.</p><div className="vehicle-summary-grid">{(summary?.by_category??[]).map(item=><div key={item.category}><small>{labels[item.category]??item.category}</small><b>{money(item.total)}</b></div>)}</div></article>
 <article className="workspace-card"><span className="workspace-card-kicker">NOVO REGISTO</span><h2>Registar despesa</h2><form className="business-form" onSubmit={submit}>
 <label>Categoria<select value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))}>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label>Viatura (opcional)<select value={form.vehicle_id} onChange={e=>setForm(p=>({...p,vehicle_id:e.target.value}))}><option value="">Despesa geral</option>{vehicles.map(v=><option key={v.id} value={v.id}>{v.registration_number} · {v.make} {v.model}</option>)}</select></label>
 <label>Descrição<input required minLength={3} maxLength={500} value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))}/></label>
 <label>Valor (MZN)<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={e=>setForm(p=>({...p,amount:e.target.value}))}/></label>
 <label>Data<input required type="date" value={form.expense_date} onChange={e=>setForm(p=>({...p,expense_date:e.target.value}))}/></label>
 <label>Referência (opcional)<input maxLength={120} value={form.reference} onChange={e=>setForm(p=>({...p,reference:e.target.value}))}/></label>
 <button className="auth-submit" disabled={busy}>{busy?"A guardar…":"Registar despesa"}</button></form></article></section>
 <section className="workspace-card" style={{marginTop:20}}><span className="workspace-card-kicker">HISTÓRICO</span><h2>Despesas registadas</h2>{rows.length===0?<p>Ainda não existem despesas neste negócio.</p>:<div className="table-wrap"><table><thead><tr><th>DATA</th><th>CATEGORIA</th><th>DESCRIÇÃO</th><th>VIATURA</th><th>VALOR</th><th>REFERÊNCIA</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{new Date(row.expense_date+"T12:00:00").toLocaleDateString("pt-MZ")}</td><td>{labels[row.category]??row.category}</td><td>{row.description}</td><td>{row.vehicles?.registration_number??"Geral"}</td><td><b>{money(Number(row.amount),row.currency_code)}</b></td><td>{row.reference??"—"}</td></tr>)}</tbody></table></div>}</section></main>;
}
