"use client";
import {useCallback,useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {buildExecutiveDashboardModel,type ExecutivePerformanceReport} from "@/lib/core/executive-dashboard";
const today=new Date().toISOString().slice(0,10);
const month=new Date(Date.UTC(new Date().getUTCFullYear(),new Date().getUTCMonth(),1)).toISOString().slice(0,10);
const labels={contracted_revenue:"Receita contratada",confirmed_charges:"Pagamentos confirmados",settled_revenue:"Receita liquidada ao locador",outstanding_amount:"Saldo global em aberto",expenses:"Despesas registadas",estimated_operating_result:"Resultado operacional estimado"} as const;
type MetricKey=keyof typeof labels;
export function ExecutiveDashboard(){
 const [from,setFrom]=useState(month),[to,setTo]=useState(today),[report,setReport]=useState<ExecutivePerformanceReport|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(true);
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const response=await fetch("/api/core/reports/financial-performance?from="+encodeURIComponent(from)+"&to="+encodeURIComponent(to),{cache:"no-store"});
   const payload=await response.json();
   if(!response.ok)throw new Error(payload.error||"Não foi possível carregar o painel executivo.");
   setReport(payload as ExecutivePerformanceReport);
  }catch(cause){setError(cause instanceof Error?cause.message:"Erro inesperado ao carregar o painel.");}
  finally{setLoading(false);}
 },[from,to]);
 useEffect(()=>{void load();},[load]);
 const model=useMemo(()=>report?buildExecutiveDashboardModel(report):null,[report]);
 const money=(value:number)=>new Intl.NumberFormat("pt-MZ",{style:"currency",currency:report?.currency_code??"MZN",maximumFractionDigits:2}).format(value);
 return <section className="workspace-executive" aria-labelledby="executive-dashboard-title">
  <div className="workspace-overview-heading">
   <div><span className="workspace-card-kicker">M6 · GESTÃO E DECISÃO</span><h2 id="executive-dashboard-title">Painel executivo</h2><p>Leitura consolidada da actividade financeira e da utilização da frota.</p></div>
   <Link href="/app/reports/business-intelligence">Análise detalhada e relatórios →</Link>
  </div>
  <div className="workspace-card executive-period">
   <label>Período inicial<input aria-label="Início do período" type="date" value={from} max={to} onChange={event=>setFrom(event.target.value)}/></label>
   <label>Período final<input aria-label="Fim do período" type="date" value={to} min={from} onChange={event=>setTo(event.target.value)}/></label>
   <button className="auth-submit" type="button" disabled={loading||!from||!to||from>to} onClick={()=>void load()}>{loading?"A actualizar…":"Actualizar painel"}</button>
  </div>
  {error&&<p className="workspace-error" role="alert">{error}</p>}
  {loading&&!report&&<div className="workspace-card" role="status">A consolidar os indicadores do negócio…</div>}
  {report&&model&&<>
   <p className="executive-period-caption" aria-live="polite">Dados de {report.period.from} a {report.period.to} · {report.fleet.period_days} dias · moeda {report.currency_code}</p>
   <div className="workspace-metric-grid executive-metrics">
    {(Object.keys(labels) as MetricKey[]).map(key=><article key={key}><span>{labels[key]}</span><strong>{money(report.summary[key])}</strong><small>{key==="contracted_revenue"?"Reservas confirmadas/concluídas":key==="confirmed_charges"?"Pagamentos confirmados; não é liquidação":key==="settled_revenue"?"Liquidações concluídas ao locador":key==="outstanding_amount"?"Posição global, não limitada ao período":"Período seleccionado"}</small></article>)}
   </div>
   <div className="executive-panels">
    <section className="workspace-card"><span className="workspace-card-kicker">EFICIÊNCIA OPERACIONAL</span><h3>Utilização média da frota</h3><strong className="executive-primary-value">{report.fleet.average_utilization_rate.toFixed(1)}%</strong><div className="executive-meter" role="progressbar" aria-label="Utilização média da frota" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0,Math.min(100,report.fleet.average_utilization_rate))}><span style={{width:Math.max(0,Math.min(100,report.fleet.average_utilization_rate))+"%"}}/></div><p>{report.fleet.vehicles} viaturas analisadas · {report.fleet.inactive_vehicle_count} sem dias reservados</p>{model.mostUtilizedVehicle&&<div className="executive-highlight"><small>Maior utilização observada</small><b>{model.mostUtilizedVehicle.registration_number} · {model.mostUtilizedVehicle.utilization_rate.toFixed(1)}%</b></div>}</section>
    <section className="workspace-card"><span className="workspace-card-kicker">ESTRUTURA DE CUSTOS</span><h3>Principais categorias de despesa</h3>{model.topExpenseCategory?<div className="executive-highlight"><small>Maior categoria</small><b>{model.topExpenseCategory.category} · {money(model.topExpenseCategory.total)}</b></div>:<p>Não existem despesas registadas neste período.</p>}{report.expenses_by_category.slice().sort((a,b)=>b.total-a.total).slice(0,5).map(row=><div className="executive-category" key={row.category}><div><span>{row.category}</span><b>{money(row.total)}</b></div><div className="executive-meter" role="progressbar" aria-label={"Peso de "+row.category+" nas despesas"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={report.summary.expenses>0?Math.round(row.total/report.summary.expenses*100):0}><span style={{width:(report.summary.expenses>0?Math.max(0,Math.min(100,row.total/report.summary.expenses*100)):0)+"%"}}/></div></div>)}</section>
   </div>
   <section className="workspace-card executive-vehicles"><div className="workspace-overview-heading"><div><span className="workspace-card-kicker">FROTA</span><h3>Viaturas em destaque</h3></div><Link href="/app/reports/business-intelligence">Ver análise completa →</Link></div>{report.by_vehicle.length===0?<p>Não existem viaturas para analisar neste período.</p>:<div className="table-wrap"><table><thead><tr><th>VIATURA</th><th>ALUGUERES CONCLUÍDOS</th><th>RECEITA</th><th>DESPESAS</th><th>UTILIZAÇÃO</th></tr></thead><tbody>{report.by_vehicle.slice(0,5).map(vehicle=><tr key={vehicle.vehicle_id}><td><b>{vehicle.registration_number}</b><small className="subline">{vehicle.make} {vehicle.model}</small></td><td>{vehicle.completed_rentals}</td><td>{money(report.by_vehicle.find(row=>row.vehicle_id===vehicle.vehicle_id)?.completed_rentals?0:0)}</td><td>—</td><td>{vehicle.utilization_rate.toFixed(1)}%</td></tr>)}</tbody></table></div>}</section>
   <section className="workspace-card executive-signals"><span className="workspace-card-kicker">PONTOS DE ATENÇÃO</span><h3>Leitura de gestão</h3>{model.signals.length===0?<p>Não foram identificados pontos de atenção pelos indicadores disponíveis.</p>:model.signals.map(signal=><article key={signal.id} className={signal.kind==="attention"?"executive-signal is-attention":"executive-signal"}><b>{signal.title}</b><p>{signal.detail}</p></article>)}</section>
   <p className="executive-disclaimer">Os indicadores são calculados a partir dos registos disponíveis no RentFlow. Receita contratada, pagamentos confirmados e liquidações são grandezas distintas. O resultado operacional é estimado, não representa lucro líquido nem substitui reconciliação contabilística.</p>
  </>}
 </section>;
}
