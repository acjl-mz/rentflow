"use client";
import {useEffect,useState} from "react";
type Metrics={vehicles:number;available_vehicles:number;customers:number;pending_reservations:number;confirmed_reservations:number};
export function BusinessOverview({businessId}:{businessId:string}){
 const [metrics,setMetrics]=useState<Metrics|null>(null),[error,setError]=useState("");
 useEffect(()=>{let active=true;setMetrics(null);setError("");void fetch("/api/core/dashboard",{cache:"no-store"}).then(async r=>{const j=await r.json();if(!r.ok)throw new Error(j.error||"Falha ao carregar indicadores.");if(active)setMetrics(j.metrics as Metrics)}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Erro inesperado.")});return()=>{active=false}},[businessId]);
 return <section className="workspace-next"><div><span className="workspace-card-kicker">VISÃO OPERACIONAL</span><h2>Resumo do negócio</h2><p>Indicadores actualizados a partir dos registos deste workspace.</p></div>{error?<p className="workspace-error" role="alert">{error}</p>:!metrics?<p>A carregar indicadores…</p>:<div className="workspace-pill-row"><span>Viaturas: <b>{metrics.vehicles}</b></span><span>Disponíveis: <b>{metrics.available_vehicles}</b></span><span>Clientes: <b>{metrics.customers}</b></span><span>Reservas pendentes: <b>{metrics.pending_reservations}</b></span><span>Confirmadas: <b>{metrics.confirmed_reservations}</b></span></div>}</section>;
}