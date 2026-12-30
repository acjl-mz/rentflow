"use client";
import {useCallback,useEffect,useState} from "react";
type Row={vehicle_id:string;registration_number:string;make:string;model:string;completed_rentals:number;contracted_revenue:number;expenses:number;operating_result:number;reserved_days:number;period_days:number;utilization_rate:number;inactive_days:number;status:string};
type Report={fleet:{period_days:number;vehicles:number;average_utilization_rate:number;inactive_vehicle_count:number};period:{from:string;to:string};currency_code:string;summary:{contracted_revenue:number;confirmed_charges:number;settled_revenue:number;outstanding_amount:number;expenses:number;estimated_operating_result:number};by_vehicle:Row[];expenses_by_category:{category:string;total:number}[];semantics:Record<string,string>;limitations:string[]};
const today=new Date().toISOString().slice(0,10),month=new Date(Date.UTC(new Date().getUTCFullYear(),new Date().getUTCMonth(),1)).toISOString().slice(0,10);
const labels:Record<string,string>={contracted_revenue:"Receita contratada",confirmed_charges:"Pagamentos confirmados",settled_revenue:"Receita liquidada ao locador",outstanding_amount:"Saldo global em aberto",expenses:"Despesas registadas",estimated_operating_result:"Resultado operacional estimado"};
export function FinancialPerformanceReport(){
 const [from,setFrom]=useState(month),[to,setTo]=useState(today),[report,setReport]=useState<Report|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(false);
 const load=useCallback(async()=>{setLoading(true);setError("");try{const r=await fetch("/api/core/reports/financial-performance?from="+encodeURIComponent(from)+"&to="+encodeURIComponent(to),{cache:"no-store"});const j=await r.json();if(!r.ok)throw new Error(j.error||"Falha ao calcular indicadores.");setReport(j as Report);}catch(e){setError(e instanceof Error?e.message:"Erro inesperado.");}finally{setLoading(false);}},[from,to]);
 useEffect(()=>{void load();},[load]);
 const money=(n:number)=>new Intl.NumberFormat("pt-MZ",{style:"currency",currency:report?.currency_code??"MZN",maximumFractionDigits:2}).format(n);
 return <section className="workspace-card" style={{marginTop:20}}>
  <span className="workspace-card-kicker">MOTOR FINANCEIRO · RECEITA, COBRANÇA E LIQUIDAÇÃO</span><h2>Desempenho financeiro</h2>
  <div className="business-form" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",alignItems:"end"}}>
   <label>De<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
   <label>Até<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label>
   <button className="auth-submit" disabled={loading||from>to} onClick={()=>void load()}>{loading?"A calcular…":"Actualizar"}</button>
  </div>
  {error&&<p className="workspace-error" role="alert">{error}</p>}
  {report&&<>
   <div className="workspace-metric-grid" style={{marginTop:18}}>{Object.entries(report.summary).map(([key,value])=><article key={key}><span>{labels[key]??key}</span><strong>{money(value)}</strong></article>)}</div>
   <h3 style={{marginTop:22}}>Desempenho por viatura</h3>
   {report.by_vehicle.length===0?<p>Sem movimentos associados a viaturas neste período.</p>:<div className="table-wrap"><table><thead><tr><th>VIATURA</th><th>ALUGUERES CONCLUÍDOS</th><th>RECEITA</th><th>DESPESAS</th><th>RESULTADO</th><th>UTILIZAÇÃO</th><th>DIAS INACTIVOS</th></tr></thead><tbody>{report.by_vehicle.map(v=><tr key={v.vehicle_id}><td><b>{v.registration_number}</b><small className="subline">{v.make} {v.model}</small></td><td>{v.completed_rentals}</td><td>{money(v.contracted_revenue)}</td><td>{money(v.expenses)}</td><td><b>{money(v.operating_result)}</b></td><td>{v.utilization_rate.toFixed(1)}%</td><td>{v.inactive_days}</td></tr>)}</tbody></table></div>}
   <h3 style={{marginTop:22}}>Utilização da frota</h3><p>A média apresentada atribui o mesmo peso a cada viatura; não é uma taxa ponderada pela dimensão da frota.</p><div className="workspace-metric-grid"><article><span>Utilização média por viatura (média simples)</span><strong>{report.fleet.average_utilization_rate.toFixed(1)}%</strong></article><article><span>Viaturas sem alugueres</span><strong>{report.fleet.inactive_vehicle_count}</strong></article><article><span>Dias analisados</span><strong>{report.fleet.period_days}</strong></article></div><h3 style={{marginTop:22}}>Despesas por categoria</h3>
   {report.expenses_by_category.length?report.expenses_by_category.map(x=><div key={x.category} style={{display:"flex",justifyContent:"space-between",padding:"9px 0",borderBottom:"1px solid var(--line)"}}><span>{x.category}</span><b>{money(x.total)}</b></div>):<p>Sem despesas registadas no período.</p>}
   <h3 style={{marginTop:22}}>Interpretação dos indicadores</h3><ul>{Object.entries(report.semantics).map(([k,v])=><li key={k}><b>{labels[k]??k}:</b> {v}</li>)}</ul>
   <ul>{report.limitations.map(x=><li key={x}>{x}</li>)}</ul>
  </>}
 </section>;
}
