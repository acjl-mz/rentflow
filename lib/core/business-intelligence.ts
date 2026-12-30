export type BiVehicle = { id: string; registration_number: string; make: string; model: string; status: string };
export type BiReservation = { id: string; vehicle_id: string; status: string; start_at: string; end_at: string; total_amount: number | string; billable_days: number };
export type BiExpense = { vehicle_id: string | null; category: string; amount: number | string };
export type BiOverdueCharge = { id: string; amount: number | string };
export type BiConfirmedPayment = { charge_id: string; amount: number | string };
const DAY_MS = 86_400_000;
const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
export function inclusivePeriodDays(from: string, to: string): number {
 const start=Date.parse(from+"T00:00:00.000Z"),end=Date.parse(to+"T00:00:00.000Z");
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)return 0;
 return Math.floor((end-start)/DAY_MS)+1;
}
function overlapDays(startAt:string,endAt:string,from:string,to:string):number {
 const periodStart=Date.parse(from+"T00:00:00.000Z"),periodEnd=Date.parse(to+"T00:00:00.000Z")+DAY_MS;
 const start=Math.max(Date.parse(startAt),periodStart),end=Math.min(Date.parse(endAt),periodEnd);
 return Number.isFinite(start)&&Number.isFinite(end)&&end>start?(end-start)/DAY_MS:0;
}
export function calculateBusinessIntelligence(input:{
 from:string;to:string;currencyCode:string;vehicles:BiVehicle[];reservations:BiReservation[];
 expenses:BiExpense[];overdueCharges:BiOverdueCharge[];confirmedPayments:BiConfirmedPayment[];
}) {
 const periodDays=inclusivePeriodDays(input.from,input.to);
 const operationalVehicles=input.vehicles.filter(v=>v.status==="available"||v.status==="rented");
 const maintenanceVehicles=input.vehicles.filter(v=>v.status==="maintenance").length;
 const inactiveVehicles=input.vehicles.filter(v=>v.status==="inactive").length;
 const activeIds=new Set(operationalVehicles.map(v=>v.id));
 const occupiedByVehicle=new Map<string,number>();
 for(const reservation of input.reservations){
  if(!activeIds.has(reservation.vehicle_id)||!["confirmed","completed"].includes(reservation.status))continue;
  const days=overlapDays(reservation.start_at,reservation.end_at,input.from,input.to);
  occupiedByVehicle.set(reservation.vehicle_id,(occupiedByVehicle.get(reservation.vehicle_id)??0)+days);
 }
 const fleetCapacityDays=operationalVehicles.length*periodDays;
 const occupiedDays=[...occupiedByVehicle.values()].reduce((sum,days)=>sum+days,0);
 const utilization=fleetCapacityDays>0?Math.min(100,occupiedDays/fleetCapacityDays*100):0;
 const revenue=input.reservations.filter(r=>r.status==="completed").reduce((sum,r)=>sum+Number(r.total_amount),0);
 const expenses=input.expenses.reduce((sum,e)=>sum+Number(e.amount),0);
 const paymentByCharge=new Map<string,number>();
 for(const payment of input.confirmedPayments)paymentByCharge.set(payment.charge_id,(paymentByCharge.get(payment.charge_id)??0)+Number(payment.amount));
 const overdue=input.overdueCharges.map(charge=>({charge_id:charge.id,outstanding:round2(Math.max(0,Number(charge.amount)-(paymentByCharge.get(charge.id)??0)))})).filter(x=>x.outstanding>0);
 const byVehicle=operationalVehicles.map(vehicle=>{
  const rentedDays=round2(occupiedByVehicle.get(vehicle.id)??0);
  return {vehicle_id:vehicle.id,registration_number:vehicle.registration_number,make:vehicle.make,model:vehicle.model,
   rented_days:rentedDays,idle_days:round2(Math.max(0,periodDays-rentedDays)),
   utilization_percent:periodDays>0?round2(Math.min(100,rentedDays/periodDays*100)):0};
 });
 const statusCount=(status:string)=>input.reservations.filter(r=>r.status===status).length;
 return {
  period:{from:input.from,to:input.to,days:periodDays},currency_code:input.currencyCode,
  summary:{
   reservations:input.reservations.length,completed_rentals:statusCount("completed"),
   confirmed_reservations:statusCount("confirmed"),pending_reservations:statusCount("pending"),
   cancelled_reservations:statusCount("cancelled"),revenue:round2(revenue),expenses:round2(expenses),
   operating_result:round2(revenue-expenses),fleet_vehicles:input.vehicles.length,
   operational_vehicles:operationalVehicles.length,maintenance_vehicles:maintenanceVehicles,inactive_vehicles:inactiveVehicles,
   fleet_capacity_days:round2(fleetCapacityDays),rented_days:round2(occupiedDays),
   idle_days_estimate:round2(Math.max(0,fleetCapacityDays-occupiedDays)),utilization_percent:round2(utilization),
   overdue_charges:overdue.length,overdue_amount:round2(overdue.reduce((sum,x)=>sum+x.outstanding,0))
  },
  by_vehicle:byVehicle,
  expenses_by_category:[...new Set(input.expenses.map(e=>e.category))].map(category=>({
   category,total:round2(input.expenses.filter(e=>e.category===category).reduce((sum,e)=>sum+Number(e.amount),0))
  })),
  limitations:[
   "A utilização é estimada pela duração efectiva das reservas confirmadas/concluídas e pela frota operacional no momento da consulta.",
   "O histórico de estados de viaturas não existe; manutenção e inactividade são uma fotografia actual, não uma série histórica.",
   "Receita considera reservas concluídas; não equivale a recebimentos bancários reconciliados.",
   "Cobranças em atraso são uma fotografia actual e descontam apenas transacções com estado confirmado.",
   "Despesas representam os registos introduzidos no RentFlow; não incluem custos externos não registados.",
   "O resultado operacional não inclui impostos, depreciações, financiamento ou custos não registados.",
   "Consultas limitadas aos primeiros 5.000 registos de reservas, despesas e cobranças."
  ]
 };
}
