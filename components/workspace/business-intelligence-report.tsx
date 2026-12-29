"use client";
import {useCallback,useEffect,useState} from "react";
type VehicleMetric={vehicle_id:string;registration_number:string;make:string;model:string;rented_days:number;idle_days:number;utilization_percent:number};
type Report={period:{from:string;to:string;days:number};currency_code:string;summary:Record<string,number>;by_vehicle:VehicleMetric[];expenses_by_category:Array<{category:string;total:number}>;limitations:string[]};
const today=new Date().toISOString().slice(0,10);
const month=new Date(Date.UTC(new Date().getUTCFullYear(),new Date().getUTCMonth(),1)).toISOString().slice(0,10);
const labels:Record<string,string>={
 reservations:"Reservas no período",completed_rentals:"Alugueres concluídos",confirmed_reservations:"Reservas confirmadas",
 pending_reservations:"Reservas pendentes",cancelled_reservations:"Reservas canceladas",revenue:"Receita de alugueres concluídos",
 expenses:"Despesas registadas",operating_result:"Resultado operacional",fleet_vehicles:"Viaturas registadas",
 operational_vehicles:"Viaturas operacionais",maintenance_vehicles:"Em manutenção",inactive_vehicles:"Inactivas",
 fleet_capacity_days:"Capacidade de frota (dias)",rented_days:"Dias alugados",idle_days_estimate:"Dias sem reserva (estimativa)",
 utilization_percent:"Utilização estimada (%)",overdue_charges:"Cobranças em atraso",overdue_amount:"Valor em atraso"
};
const moneyKeys=new Set(["revenue","expenses","operating_result","overdue_amount"]);
export function BusinessIntelligenceReport(){
 const [from,setFrom]=useState(month),[to,setTo]=useState(today),[report,setReport]=useState<Report|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(false);
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const response=await fetch("/api/core/reports/bi?from="+encodeURIComponent(from)+"&to="+encodeURIComponent(to),{cache:"no-store"});
   const payload=await response.json();if(!response.ok)throw new Error(payload.error||"Não foi possível gerar os indicadores.");
   setReport(payload as Report);
  }catch(cause){setError(cause instanceof Error?cause.message:"Erro inesperado.");}
  finally{setLoading(false);}
 },[from,to]);
 useEffect(()=>{void load();},[load]);
 const format=(key:string,value:number)=>moneyKeys.has(key)
  ?new Intl.NumberFormat("pt-MZ",{style:"currency",currency:report?.currency_code??"MZN",maximumFractionDigits:2}).format(value)
  :key==="utilization_percent"?value.toFixed(1)+"%":value.toLocaleString("pt-MZ");
 return <main className="workspace-home">
  <div className="workspace-intro"><span className="auth-eyebrow">RENTFLOW BUSINESS · INTELIGÊNCIA DE NEGÓCIO</span><h1>Business Intelligence</h1><p>Visão consolidada da actividade, utilização da frota, rentabilidade e cobranças em atraso.</p></div>
  <section className="workspace-card"><div className="business-form" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",alignItems:"end"}}>
   <label>De<input type="date" value={from} onChange={event=>setFrom(event.target.value)}/></label>
   <label>Até<input type="date" value={to} onChange={event=>setTo(event.target.value)}/></label>
   <button className="auth-submit" disabled={loading||from>to} onClick={()=>void load()}>{loading?"A calcular…":"Actualizar indicadores"}</button>
   <a className="auth-submit" href={"/api/core/reports/bi?from="+encodeURIComponent(from)+"&to="+encodeURIComponent(to)+"&format=csv"} aria-disabled={from>to}>Exportar CSV</a>
  </div></section>
  {error&&<p className="workspace-error" role="alert">{error}</p>}
  {report&&<>
   <p className="workspace-card-kicker" aria-live="polite">Período: {report.period.from} a {report.period.to} · {report.period.days} dias · fotografia actual das cobranças e estados da frota</p>
   <section className="workspace-metric-grid" style={{marginTop:20}}>
    {Object.entries(report.summary).map(([key,value])=><article key={key}><span>{labels[key]??key}</span><strong>{format(key,value)}</strong></article>)}
   </section>
   <section className="workspace-card" style={{marginTop:20}}><span className="workspace-card-kicker">UTILIZAÇÃO E INACTIVIDADE</span><h2>Desempenho por viatura</h2>
    {report.by_vehicle.length===0?<p>Não existem viaturas operacionais para o período seleccionado.</p>:<div className="table-wrap"><table><thead><tr><th>VIATURA</th><th>DIAS ALUGADOS</th><th>DIAS SEM RESERVA</th><th>UTILIZAÇÃO</th></tr></thead><tbody>{report.by_vehicle.map(row=><tr key={row.vehicle_id}><td><b>{row.registration_number}</b><small className="subline">{row.make} {row.model}</small></td><td>{row.rented_days.toFixed(2)}</td><td>{row.idle_days.toFixed(2)}</td><td><b>{row.utilization_percent.toFixed(1)}%</b></td></tr>)}</tbody></table></div>}
   </section>
   <section className="workspace-card" style={{marginTop:20}}><span className="workspace-card-kicker">ESTRUTURA DE CUSTOS</span><h2>Despesas por categoria</h2>
    {report.expenses_by_category.length===0?<p>Sem despesas registadas neste período.</p>:report.expenses_by_category.map(row=><div key={row.category} style={{display:"flex",justifyContent:"space-between",padding:"10px 0",borderBottom:"1px solid var(--line)"}}><span>{row.category}</span><b>{format("expenses",row.total)}</b></div>)}
   </section>
   <section className="workspace-card" style={{marginTop:20}}><h2>Critérios de leitura</h2><ul>{report.limitations.map(item=><li key={item}>{item}</li>)}</ul></section>
  </>}
 </main>;
}
