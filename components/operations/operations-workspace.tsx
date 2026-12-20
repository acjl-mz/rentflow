"use client";

import { Fragment, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { FleetVehicleTools } from "@/components/operations/fleet-vehicle-tools";

type Vehicle={id:string;registration_number:string;make:string;model:string;model_year:number|null;status:string;daily_rate:number;currency_code:string};
type Customer={id:string;full_name:string;phone:string|null;email:string|null;status:string};
type Reservation={id:string;vehicle_id:string;customer_id:string;start_at:string;end_at:string;status:string;daily_rate:number;total_amount:number;currency_code:string;vehicles?:{registration_number:string;make:string;model:string}|null;customers?:{full_name:string}|null};
type Tab="overview"|"vehicles"|"customers"|"reservations"|"availability"|"extensions"|"history";
type Extension={id:string;reservation_id:string;requested_end_at:string;status:string;reason:string|null;decision_note:string|null;created_at:string};
type AuditEvent={id:number;action:string;entity_type:string;entity_id:string|null;occurred_at:string;metadata:Record<string,unknown>};

const money=(value:number)=>new Intl.NumberFormat("pt-MZ",{style:"currency",currency:"MZN",maximumFractionDigits:0}).format(value||0);
const date=(value:string)=>new Intl.DateTimeFormat("pt-MZ",{dateStyle:"medium"}).format(new Date(value));

export function OperationsWorkspace({businessName}:{businessName:string}){
 const [tab,setTab]=useState<Tab>("overview");
 const [vehicles,setVehicles]=useState<Vehicle[]>([]);
 const [customers,setCustomers]=useState<Customer[]>([]);
 const [reservations,setReservations]=useState<Reservation[]>([]);
 const [history,setHistory]=useState<AuditEvent[]>([]);
 const [extensions,setExtensions]=useState<Extension[]>([]);
 const [selectedVehicle,setSelectedVehicle]=useState<string|null>(null);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [vehicleForm,setVehicleForm]=useState({registration_number:"",make:"",model:"",model_year:"",daily_rate:""});
 const [customerForm,setCustomerForm]=useState({full_name:"",phone:"",email:""});
 const [availability,setAvailability]=useState<{id:string;vehicle_id:string;customer_id:string;start_at:string;end_at:string;status:string;vehicles?:{registration_number:string;make:string;model:string}|null}[]>([]);
 const [availabilityMonth,setAvailabilityMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
 const [editingCustomer,setEditingCustomer]=useState<string|null>(null);
 const [editCustomerForm,setEditCustomerForm]=useState({full_name:"",phone:"",email:"",status:"active"});
 const [reservationForm,setReservationForm]=useState({vehicle_id:"",customer_id:"",start_at:"",end_at:"",daily_rate:""});

 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const responses=await Promise.all([
    fetch("/api/operations/vehicles",{cache:"no-store"}),
    fetch("/api/operations/customers",{cache:"no-store"}),
    fetch("/api/operations/reservations",{cache:"no-store"}),
    fetch("/api/operations/history",{cache:"no-store"}),
    fetch("/api/operations/reservation-extensions",{cache:"no-store"}),
    fetch("/api/operations/availability?from="+new Date(new Date().getFullYear(),new Date().getMonth(),1).toISOString()+"&to="+new Date(new Date().getFullYear(),new Date().getMonth()+1,1).toISOString(),{cache:"no-store"})
   ]);
   const payloads=await Promise.all(responses.map(r=>r.json()));
   const failed=responses.findIndex(r=>!r.ok);
   if(failed>=0)throw new Error(payloads[failed]?.error||"Não foi possível carregar a operação.");
   setVehicles(payloads[0].vehicles||[]);setCustomers(payloads[1].customers||[]);setReservations(payloads[2].reservations||[]);setHistory(payloads[3].events||[]);setExtensions(payloads[4].extensions||[]);setAvailability(payloads[5].reservations||[]);
  }catch(e){setError(e instanceof Error?e.message:"Erro de comunicação.");}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{void load();},[load]);
 useEffect(()=>{
  const from=new Date(availabilityMonth.getFullYear(),availabilityMonth.getMonth(),1);
  const to=new Date(availabilityMonth.getFullYear(),availabilityMonth.getMonth()+1,1);
  let cancelled=false;
  void fetch("/api/operations/availability?from="+from.toISOString()+"&to="+to.toISOString(),{cache:"no-store"})
   .then(async response=>{const payload=await response.json();if(!response.ok)throw new Error(payload.error||"Falha ao carregar calendário.");if(!cancelled)setAvailability(payload.reservations||[]);})
   .catch(error=>{if(!cancelled)setError(error instanceof Error?error.message:"Falha ao carregar calendário.");});
  return ()=>{cancelled=true;};
 },[availabilityMonth]);


 async function submit(event:FormEvent<HTMLFormElement>,endpoint:string,body:unknown,success:string){
  event.preventDefault();setSaving(true);setError("");setNotice("");
  try{
   const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
   const payload=await response.json();
   if(!response.ok)throw new Error(payload.error||"Não foi possível guardar os dados.");
   setNotice(success);await load();
  }catch(e){setError(e instanceof Error?e.message:"Erro de comunicação.");}
  finally{setSaving(false);}
 }
 async function postJson(endpoint:string,body:unknown,success:string){
  setSaving(true);setError("");setNotice("");
  try{const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const payload=await response.json();if(!response.ok)throw new Error(payload.error||"Não foi possível guardar.");setNotice(success);await load();}
  catch(e){setError(e instanceof Error?e.message:"Erro de comunicação.");}
  finally{setSaving(false);}
 }
 async function patch(endpoint:string,body:unknown,success:string){
  setSaving(true);setError("");setNotice("");
  try{const response=await fetch(endpoint,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const payload=await response.json();if(!response.ok)throw new Error(payload.error||"Não foi possível actualizar.");setNotice(success);await load();}
  catch(e){setError(e instanceof Error?e.message:"Erro de comunicação.");}
  finally{setSaving(false);}
 }
 const activeVehicles=useMemo(()=>vehicles.filter(v=>v.status!=="inactive"),[vehicles]);
 const rented=vehicles.filter(v=>v.status==="rented").length;
 const reserved=vehicles.filter(v=>v.status==="reserved").length;
 const available=vehicles.filter(v=>v.status==="available").length;

 return <main className="ops-shell">
  <div className="ops-heading">
   <div><span className="ops-eyebrow">CENTRO OPERACIONAL · {businessName}</span><h1>Gestão da operação</h1><p>Frota, clientes e reservas num único espaço de trabalho.</p></div>
   <button className="ops-refresh" onClick={()=>void load()} disabled={loading}>↻ Actualizar</button>
  </div>
  <nav className="ops-tabs" aria-label="Secções operacionais">
   {(["overview","vehicles","customers","reservations","availability","extensions","history"] as Tab[]).map(item=><button key={item} className={tab===item?"active":""} onClick={()=>setTab(item)}>{({overview:"Visão geral",vehicles:"Frota",customers:"Clientes",reservations:"Reservas",history:"Histórico",extensions:"Extensões",availability:"Disponibilidade"})[item]}</button>)}
  </nav>
  {error&&<p className="ops-alert" role="alert">{error}</p>}{notice&&<p className="ops-notice" role="status">{notice}</p>}
  {loading?<section className="ops-panel ops-loading">A carregar dados operacionais…</section>:<>
   {tab==="overview"&&<><section className="ops-metrics">
    <article><span>Viaturas registadas</span><strong>{vehicles.length}</strong><small>Na frota do negócio activo</small></article>
    <article><span>Disponíveis</span><strong>{available}</strong><small>Prontas para reserva</small></article>
    <article><span>Alugadas</span><strong>{rented}</strong><small>Em utilização</small></article>
    <article><span>Reservas</span><strong>{reservations.length}</strong><small>{reserved} viaturas marcadas como reservadas</small></article>
   </section><section className="ops-columns"><article className="ops-panel"><div className="ops-panel-title"><div><h2>Reservas recentes</h2><p>Movimento mais recente do negócio</p></div><button onClick={()=>setTab("reservations")}>Ver todas →</button></div>
    {reservations.length?<div className="ops-table-wrap"><table><thead><tr><th>Viatura</th><th>Cliente</th><th>Período</th><th>Estado</th></tr></thead><tbody>{reservations.slice(0,6).map(r=><tr key={r.id}><td><b>{r.vehicles?.registration_number||"—"}</b><small>{r.vehicles?.make} {r.vehicles?.model}</small></td><td>{r.customers?.full_name||"—"}</td><td>{date(r.start_at)} – {date(r.end_at)}</td><td><select aria-label={"Estado da reserva "+r.id} value={r.status} disabled={saving} onChange={e=>void patch("/api/operations/reservations/"+r.id,{status:e.target.value},"Estado da reserva actualizado.")}><option value="draft">Rascunho</option><option value="pending">Pendente</option><option value="confirmed">Confirmada</option><option value="active">Activa</option><option value="completed">Concluída</option><option value="cancelled">Cancelada</option></select></td></tr>)}</tbody></table></div>:<div className="ops-empty"><b>Ainda não existem reservas.</b><span>Quando criar a primeira reserva, o movimento aparecerá aqui.</span></div>}
   </article><article className="ops-panel"><div className="ops-panel-title"><div><h2>Atalhos operacionais</h2><p>Registe actividade sem sair do workspace</p></div></div><div className="ops-shortcuts"><button onClick={()=>setTab("vehicles")}><b>＋</b><span>Adicionar viatura</span><small>Registo da frota</small></button><button onClick={()=>setTab("customers")}><b>＋</b><span>Novo cliente</span><small>Dados de contacto</small></button><button onClick={()=>setTab("reservations")}><b>＋</b><span>Criar reserva</span><small>Viatura e período</small></button></div></article></section></>}
   {tab==="vehicles"&&<section className="ops-columns"><article className="ops-panel"><div className="ops-panel-title"><div><h2>Frota</h2><p>{vehicles.length} viatura(s) registada(s)</p></div></div>{vehicles.length?<div className="ops-table-wrap"><table><thead><tr><th>Matrícula</th><th>Viatura</th><th>Estado</th><th>Tarifa/dia</th><th></th></tr></thead><tbody>{vehicles.map(v=><Fragment key={v.id}><tr><td><b>{v.registration_number}</b></td><td>{v.make} {v.model} {v.model_year||""}</td><td><span className={"ops-status "+v.status}>{v.status}</span></td><td>{money(v.daily_rate)}</td><td><button type="button" onClick={()=>setSelectedVehicle(selectedVehicle===v.id?null:v.id)}>Detalhes</button></td></tr>{selectedVehicle===v.id&&<tr key={v.id+"-details"}><td colSpan={5}><FleetVehicleTools vehicle={v} onSaved={()=>void load()}/></td></tr>}</Fragment>)}</tbody></table></div>:<div className="ops-empty"><b>A frota ainda está vazia.</b><span>Registe a primeira viatura no formulário ao lado.</span></div>}</article>
   <article className="ops-panel"><h2>Registar viatura</h2><p className="ops-subtitle">Os dados ficam associados ao negócio activo.</p><form className="ops-form" onSubmit={e=>void submit(e,"/api/operations/vehicles",{...vehicleForm,model_year:vehicleForm.model_year||null,daily_rate:Number(vehicleForm.daily_rate||0)},"Viatura registada com sucesso.")}>
    <label>Matrícula<input required maxLength={32} value={vehicleForm.registration_number} onChange={e=>setVehicleForm({...vehicleForm,registration_number:e.target.value})} placeholder="Ex.: AAB-123-MC"/></label>
    <div className="ops-form-row"><label>Marca<input required maxLength={80} value={vehicleForm.make} onChange={e=>setVehicleForm({...vehicleForm,make:e.target.value})}/></label><label>Modelo<input required maxLength={100} value={vehicleForm.model} onChange={e=>setVehicleForm({...vehicleForm,model:e.target.value})}/></label></div>
    <div className="ops-form-row"><label>Ano<input type="number" min="1950" max="2100" value={vehicleForm.model_year} onChange={e=>setVehicleForm({...vehicleForm,model_year:e.target.value})}/></label><label>Tarifa diária (MZN)<input type="number" min="0" step="0.01" value={vehicleForm.daily_rate} onChange={e=>setVehicleForm({...vehicleForm,daily_rate:e.target.value})}/></label></div>
    <button className="ops-primary" disabled={saving}>{saving?"A guardar…":"Guardar viatura"}</button>
   </form></article></section>}
   {tab==="customers"&&<section className="ops-columns"><article className="ops-panel"><div className="ops-panel-title"><div><h2>Clientes</h2><p>{customers.length} cliente(s) registado(s)</p></div></div>{customers.length?<div className="ops-table-wrap"><table><thead><tr><th>Nome</th><th>Telefone</th><th>Email</th><th>Estado</th><th></th></tr></thead><tbody>{customers.map(c=><Fragment key={c.id}><tr key={c.id}><td><b>{c.full_name}</b></td><td>{c.phone||"—"}</td><td>{c.email||"—"}</td><td><select aria-label={"Estado de "+c.full_name} value={c.status} disabled={saving} onChange={e=>void patch("/api/operations/customers/"+c.id,{status:e.target.value},"Estado do cliente actualizado.")}><option value="active">Activo</option><option value="inactive">Inactivo</option><option value="blocked">Bloqueado</option></select></td><td><button type="button" onClick={()=>{setEditingCustomer(editingCustomer===c.id?null:c.id);setEditCustomerForm({full_name:c.full_name,phone:c.phone||"",email:c.email||"",status:c.status});}}>Editar</button></td></tr>{editingCustomer===c.id&&<tr key={c.id+"-edit"}><td colSpan={5}><form className="ops-form fleet-edit" onSubmit={e=>{e.preventDefault();void patch("/api/operations/customers/"+c.id,editCustomerForm,"Cliente actualizado.");setEditingCustomer(null);}}><label>Nome completo<input required minLength={2} maxLength={160} value={editCustomerForm.full_name} onChange={e=>setEditCustomerForm({...editCustomerForm,full_name:e.target.value})}/></label><div className="ops-form-row"><label>Telefone<input value={editCustomerForm.phone} onChange={e=>setEditCustomerForm({...editCustomerForm,phone:e.target.value})}/></label><label>Email<input type="email" value={editCustomerForm.email} onChange={e=>setEditCustomerForm({...editCustomerForm,email:e.target.value})}/></label></div><label>Estado<select value={editCustomerForm.status} onChange={e=>setEditCustomerForm({...editCustomerForm,status:e.target.value})}><option value="active">Activo</option><option value="inactive">Inactivo</option><option value="blocked">Bloqueado</option></select></label><div className="ops-form-row"><button className="ops-primary" disabled={saving}>Guardar alterações</button><button type="button" onClick={()=>setEditingCustomer(null)}>Cancelar</button></div></form></td></tr></Fragment>)}</tbody></table></div>:<div className="ops-empty"><b>Ainda não existem clientes.</b><span>Adicione clientes para os associar às reservas.</span></div>}</article>
   <article className="ops-panel"><h2>Registar cliente</h2><p className="ops-subtitle">Informação de contacto essencial.</p><form className="ops-form" onSubmit={e=>void submit(e,"/api/operations/customers",customerForm,"Cliente registado com sucesso.")}>
    <label>Nome completo<input required minLength={2} maxLength={160} value={customerForm.full_name} onChange={e=>setCustomerForm({...customerForm,full_name:e.target.value})}/></label>
    <label>Telefone<input maxLength={40} value={customerForm.phone} onChange={e=>setCustomerForm({...customerForm,phone:e.target.value})}/></label>
    <label>Email<input type="email" maxLength={254} value={customerForm.email} onChange={e=>setCustomerForm({...customerForm,email:e.target.value})}/></label>
    <button className="ops-primary" disabled={saving}>{saving?"A guardar…":"Guardar cliente"}</button>
   </form></article></section>}
   {tab==="availability"&&<section className="ops-panel"><div className="ops-panel-title"><div><h2>Calendário de disponibilidade</h2><p>Reservas e períodos ocupados da frota.</p></div><div className="ops-form-row"><button type="button" onClick={()=>setAvailabilityMonth(new Date(availabilityMonth.getFullYear(),availabilityMonth.getMonth()-1,1))}>←</button><b>{new Intl.DateTimeFormat("pt-MZ",{month:"long",year:"numeric"}).format(availabilityMonth)}</b><button type="button" onClick={()=>setAvailabilityMonth(new Date(availabilityMonth.getFullYear(),availabilityMonth.getMonth()+1,1))}>→</button></div></div><div className="ops-table-wrap"><table><thead><tr><th>Viatura</th><th>Início</th><th>Fim</th><th>Estado</th><th>Cliente</th></tr></thead><tbody>{availability.filter(a=>{const start=new Date(a.start_at),end=new Date(a.end_at),from=availabilityMonth,to=new Date(availabilityMonth.getFullYear(),availabilityMonth.getMonth()+1,1);return start<to&&end>=from;}).map(a=><tr key={a.id}><td><b>{a.vehicles?.registration_number||"—"}</b><small>{a.vehicles?.make} {a.vehicles?.model}</small></td><td>{new Intl.DateTimeFormat("pt-MZ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(a.start_at))}</td><td>{new Intl.DateTimeFormat("pt-MZ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(a.end_at))}</td><td>{a.status}</td><td>{a.customer_id.slice(0,8)}</td></tr>)}</tbody></table></div>{availability.length===0&&<p className="ops-empty">Sem reservas ocupadas neste período.</p>}<p className="ops-subtitle">A disponibilidade livre corresponde aos intervalos sem reservas activas. O servidor impede sobreposições.</p></section>}
   {tab==="extensions"&&<section className="ops-panel"><div className="ops-panel-title"><div><h2>Extensões de reservas</h2><p>Pedidos de prolongamento e decisões do negócio activo.</p></div></div>{extensions.length?<div className="ops-table-wrap"><table><thead><tr><th>Reserva</th><th>Nova data final</th><th>Motivo</th><th>Estado</th><th>Decisão</th></tr></thead><tbody>{extensions.map(x=><tr key={x.id}><td>{x.reservation_id.slice(0,8)}</td><td>{date(x.requested_end_at)}</td><td>{x.reason||"—"}</td><td>{x.status}</td><td>{x.status==="requested"? <><button type="button" disabled={saving} onClick={()=>void patch("/api/operations/reservation-extensions/"+x.id,{status:"approved"},"Extensão aprovada.")}>Aprovar</button> <button type="button" disabled={saving} onClick={()=>void patch("/api/operations/reservation-extensions/"+x.id,{status:"rejected"},"Extensão rejeitada.")}>Rejeitar</button></> : x.decision_note||"—"}</td></tr>)}</tbody></table></div>:<div className="ops-empty">Ainda não existem pedidos de extensão.</div>}</section>}
   {tab==="history"&&<section className="ops-panel"><div className="ops-panel-title"><div><h2>Histórico operacional</h2><p>Registos de alterações efectuadas no negócio activo.</p></div></div>{history.length?<div className="ops-table-wrap"><table><thead><tr><th>Data</th><th>Evento</th><th>Entidade</th><th>Referência</th></tr></thead><tbody>{history.map(h=><tr key={h.id}><td>{date(h.occurred_at)}</td><td>{h.action}</td><td>{h.entity_type}</td><td>{h.entity_id||"—"}</td></tr>)}</tbody></table></div>:<div className="ops-empty">Ainda não existem eventos operacionais.</div>}</section>}
   {tab==="reservations"&&<section className="ops-columns"><article className="ops-panel"><div className="ops-panel-title"><div><h2>Reservas</h2><p>{reservations.length} reserva(s) registada(s)</p></div></div>{reservations.length?<div className="ops-table-wrap"><table><thead><tr><th>Viatura</th><th>Cliente</th><th>Início</th><th>Fim</th><th>Total</th><th>Estado</th></tr></thead><tbody>{reservations.map(r=><tr key={r.id}><td><b>{r.vehicles?.registration_number||"—"}</b><small>{r.vehicles?.make} {r.vehicles?.model}</small></td><td>{r.customers?.full_name||"—"}</td><td>{date(r.start_at)}</td><td>{date(r.end_at)}</td><td>{money(r.total_amount)}</td><td><span className={"ops-status "+r.status}>{r.status}</span> <button type="button" onClick={()=>{const value=window.prompt("Nova data final (AAAA-MM-DDTHH:mm)");if(!value)return;void postJson("/api/operations/reservation-extensions",{reservation_id:r.id,requested_end_at:new Date(value).toISOString(),reason:"Pedido registado pela operação"},"Pedido de extensão criado.");}}>Pedir extensão</button></td></tr>)}</tbody></table></div>:<div className="ops-empty"><b>Sem reservas registadas.</b><span>Crie a primeira reserva quando existirem viaturas e clientes.</span></div>}</article>
   <article className="ops-panel"><h2>Criar reserva</h2><p className="ops-subtitle">O sistema rejeita períodos sobrepostos para a mesma viatura.</p>{(!activeVehicles.length||!customers.length)&&<p className="ops-hint">Registe pelo menos uma viatura e um cliente antes de criar reservas.</p>}
    <form className="ops-form" onSubmit={e=>void submit(e,"/api/operations/reservations",{...reservationForm,start_at:new Date(reservationForm.start_at).toISOString(),end_at:new Date(reservationForm.end_at).toISOString(),daily_rate:Number(reservationForm.daily_rate)}, "Reserva criada com sucesso.")}>
     <label>Viatura<select required value={reservationForm.vehicle_id} onChange={e=>{const v=activeVehicles.find(x=>x.id===e.target.value);setReservationForm({...reservationForm,vehicle_id:e.target.value,daily_rate:String(v?.daily_rate??0)});}}><option value="">Seleccione uma viatura</option>{activeVehicles.map(v=><option key={v.id} value={v.id}>{v.registration_number} · {v.make} {v.model}</option>)}</select></label>
     <label>Cliente<select required value={reservationForm.customer_id} onChange={e=>setReservationForm({...reservationForm,customer_id:e.target.value})}><option value="">Seleccione um cliente</option>{customers.filter(c=>c.status==="active").map(c=><option key={c.id} value={c.id}>{c.full_name}</option>)}</select></label>
     <div className="ops-form-row"><label>Início<input required type="datetime-local" value={reservationForm.start_at} onChange={e=>setReservationForm({...reservationForm,start_at:e.target.value})}/></label><label>Fim<input required type="datetime-local" value={reservationForm.end_at} onChange={e=>setReservationForm({...reservationForm,end_at:e.target.value})}/></label></div>
     <label>Tarifa diária (MZN)<input required type="number" min="0" step="0.01" value={reservationForm.daily_rate} onChange={e=>setReservationForm({...reservationForm,daily_rate:e.target.value})}/></label>
     <button className="ops-primary" disabled={saving||!activeVehicles.length||!customers.length}>{saving?"A guardar…":"Criar reserva"}</button>
    </form>
   </article></section>}
  </>}
 </main>;
}
