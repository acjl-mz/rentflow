export type PerformanceReservation = { id:string; vehicle_id:string|null; status:string; start_at:string; end_at:string; total_amount:number|string; currency_code?:string|null };
export type PerformanceExpense = { id:string; vehicle_id:string|null; category:string; amount:number|string; currency_code:string; expense_date:string };
export type PerformanceCharge = { id:string; amount:number|string; currency_code:string; status:string; due_at:string|null };
export type PerformancePayment = { id:string; charge_id:string; amount:number|string; currency_code:string; status:string; confirmed_at:string|null };
export type PerformanceSettlement = { id:string; amount:number|string; currency_code:string; status:string; beneficiary_type:string; created_at:string; settled_at:string|null };
export type PerformanceVehicle = { id:string; registration_number:string; make:string; model:string; status:string };

const money=(value:number|string)=>{const n=Number(value);if(!Number.isFinite(n)||n<0)throw new Error("Invalid financial amount");return Math.round((n+Number.EPSILON)*100)/100;};
const round=(n:number)=>Math.round((n+Number.EPSILON)*100)/100;
const inPeriod=(value:string|null|undefined,from:string,to:string)=>!!value&&value.slice(0,10)>=from&&value.slice(0,10)<=to;
const validDate=(value:string)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const date=new Date(value+"T00:00:00.000Z");return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;};

export function calculateFinancialPerformance(input:{
 from:string;to:string;currencyCode:string;vehicles:PerformanceVehicle[];reservations:PerformanceReservation[];
 expenses:PerformanceExpense[];charges:PerformanceCharge[];payments:PerformancePayment[];settlements:PerformanceSettlement[];
}) {
 if(!validDate(input.from)||!validDate(input.to)||input.from>input.to)throw new Error("Invalid reporting period");
 const sameCurrency=(currency:string)=>currency===input.currencyCode;
 // Currency filters apply to monetary aggregates, never to physical fleet utilization.
 const allReservations=input.reservations;
 const reservations=allReservations.filter(r=>!!r.currency_code&&sameCurrency(r.currency_code));
 const expenses=input.expenses.filter(e=>sameCurrency(e.currency_code));
 const charges=input.charges.filter(c=>sameCurrency(c.currency_code));
 const payments=input.payments.filter(p=>sameCurrency(p.currency_code)&&p.status==="confirmed");
 const settlements=input.settlements.filter(s=>sameCurrency(s.currency_code)&&s.beneficiary_type==="lessor");
 const contracted=reservations.filter(r=>["confirmed","completed"].includes(r.status)&&inPeriod(r.end_at,input.from,input.to)).reduce((s,r)=>s+money(r.total_amount),0);
 const confirmedByCharge=new Map<string,number>();
 for(const p of payments)confirmedByCharge.set(p.charge_id,(confirmedByCharge.get(p.charge_id)??0)+money(p.amount));
 const charged=payments.filter(p=>inPeriod(p.confirmed_at,input.from,input.to)).reduce((s,p)=>s+money(p.amount),0);
 const settled=settlements.filter(s=>s.status==="settled"&&s.settled_at!==null).reduce((s,sx)=>s+money(sx.amount),0);
 const expenseTotal=expenses.reduce((s,e)=>s+money(e.amount),0);
 const completedRevenue=reservations.filter(r=>r.status==="completed"&&inPeriod(r.end_at,input.from,input.to)).reduce((s,r)=>s+money(r.total_amount),0);
 const periodStart=Date.parse(input.from+"T00:00:00.000Z"),periodEnd=Date.parse(input.to+"T00:00:00.000Z");
 const periodDays=Math.floor((periodEnd-periodStart)/86400000)+1;
 const reservedDays=(vehicleId:string)=>{
  const intervals=allReservations.filter(r=>r.vehicle_id===vehicleId&&["confirmed","completed"].includes(r.status)).map(r=>({
   start:Math.max(periodStart,Date.parse(r.start_at)),
   end:Math.min(periodEnd+86399999,Date.parse(r.end_at))
  })).filter(r=>Number.isFinite(r.start)&&Number.isFinite(r.end)&&r.end>=r.start).map(r=>({start:Math.floor(r.start/86400000)*86400000,end:Math.floor(r.end/86400000)*86400000})).sort((a,b)=>a.start-b.start);
  let total=0,current:typeof intervals[number]|null=null;
  for(const interval of intervals){
   if(!current){current={...interval};continue;}
   if(interval.start<=current.end+86400000)current.end=Math.max(current.end,interval.end);
   else{total+=Math.floor((current.end-current.start)/86400000)+1;current={...interval};}
  }
  if(current)total+=Math.floor((current.end-current.start)/86400000)+1;
  return Math.min(periodDays,total);
 };
 const outstanding=charges.filter(c=>!["cancelled","expired"].includes(c.status)).reduce((s,c)=>s+Math.max(0,money(c.amount)-(confirmedByCharge.get(c.id)??0)),0);
 const vehicleRows=input.vehicles.map(v=>{
  const income=reservations.filter(r=>r.vehicle_id===v.id&&r.status==="completed"&&inPeriod(r.end_at,input.from,input.to)).reduce((s,r)=>s+money(r.total_amount),0);
  const cost=expenses.filter(e=>e.vehicle_id===v.id).reduce((s,e)=>s+money(e.amount),0);
  const rentedDays=reservedDays(v.id);
  return {vehicle_id:v.id,registration_number:v.registration_number,make:v.make,model:v.model,status:v.status,completed_rentals:reservations.filter(r=>r.vehicle_id===v.id&&r.status==="completed"&&inPeriod(r.end_at,input.from,input.to)).length,contracted_revenue:income,expenses:cost,operating_result:round(income-cost),reserved_days:rentedDays,period_days:periodDays,utilization_rate:round(periodDays?100*rentedDays/periodDays:0),inactive_days:Math.max(0,periodDays-rentedDays)};
 }).sort((a,b)=>b.utilization_rate-a.utilization_rate);
 const categoryTotals=[...new Set(expenses.map(e=>e.category))].map(category=>({category,total:round(expenses.filter(e=>e.category===category).reduce((s,e)=>s+money(e.amount),0))}));
 return {
  period:{from:input.from,to:input.to},currency_code:input.currencyCode,
  summary:{contracted_revenue:round(contracted),confirmed_charges:round(charged),settled_revenue:round(settled),outstanding_amount:round(outstanding),expenses:round(expenseTotal),estimated_operating_result:round(completedRevenue-expenseTotal)},
  by_vehicle:vehicleRows,fleet:{period_days:periodDays,vehicles:vehicleRows.length,average_utilization_rate:round(vehicleRows.length?vehicleRows.reduce((s,v)=>s+v.utilization_rate,0)/vehicleRows.length:0),inactive_vehicle_count:vehicleRows.filter(v=>v.reserved_days===0).length},expenses_by_category:categoryTotals,
  semantics:{contracted_revenue:"Reservas confirmadas/concluídas; não representa dinheiro recebido.",confirmed_charges:"Transacções de pagamento com estado confirmed; não implica liquidação ao locador.",settled_revenue:"Liquidações do beneficiário lessor com estado settled e settled_at preenchido.",estimated_operating_result:"Receita de alugueres concluídos menos despesas registadas no período; não é lucro líquido."},
  limitations:["As métricas agregadas usam apenas a moeda do negócio; não há conversão cambial.","O saldo em aberto é a posição global das cobranças não canceladas/não expiradas, deduzida dos pagamentos confirmados históricos; não é limitado ao período seleccionado.","A utilização conta dias de calendário UTC em que existe intersecção com uma reserva confirmada ou concluída; sobreposições no mesmo dia são contadas uma única vez.","A receita por viatura usa alugueres concluídos e despesas associadas à viatura; despesas sem viatura só entram no total global.","O resultado operacional é estimado e não inclui impostos, depreciações, financiamento nem custos não registados.","A receita contratada, cobranças confirmadas e liquidações são grandezas distintas e não devem ser somadas."]
 };
}
