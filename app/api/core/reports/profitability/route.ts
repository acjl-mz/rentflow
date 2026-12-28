import {NextResponse} from "next/server";
import {createApiContext} from "@/lib/auth/api-context";
import {getBusinessPermissions} from "@/lib/core/business-permissions";
export const dynamic="force-dynamic";
const validDate=(v:string|null)=>{if(!v||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const parsed=new Date(v+"T00:00:00Z");return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===v;};
export async function GET(request:Request){
 const context=await createApiContext(request);if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 const currencyCode=business.currency_code;if(!currencyCode)return NextResponse.json({error:"A moeda do negócio não está configurada."},{status:409});
 if(!getBusinessPermissions(business.role).canViewFinancials)return NextResponse.json({error:"Sem permissão para consultar rentabilidade."},{status:403});
 const url=new URL(request.url),now=new Date(),defaultFrom=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString().slice(0,10),defaultTo=now.toISOString().slice(0,10);
 const from=url.searchParams.get("from")??defaultFrom,to=url.searchParams.get("to")??defaultTo;
 if(!validDate(from)||!validDate(to)||from>to)return NextResponse.json({error:"Período inválido."},{status:422});
 const endExclusive=new Date(Date.parse(to+"T00:00:00Z")+86400000).toISOString();
 const [reservations,expenses,vehicles]=await Promise.all([
  supabase.from("reservations").select("id,vehicle_id,total_amount,currency_code,start_at,end_at,vehicles(registration_number,make,model)").eq("business_id",business.id).eq("status","completed").eq("currency_code",currencyCode).gte("end_at",from+"T00:00:00.000Z").lt("end_at",endExclusive).limit(5000),
  supabase.from("business_expenses").select("id,vehicle_id,category,amount,currency_code,expense_date").eq("business_id",business.id).eq("currency_code",business.currency_code).gte("expense_date",from).lte("expense_date",to).limit(5000),
  supabase.from("vehicles").select("id,registration_number,make,model").eq("business_id",business.id).limit(2000)
 ]);
 const failed=[reservations,expenses,vehicles].find(x=>x.error);if(failed)return NextResponse.json({error:"Não foi possível calcular a rentabilidade do período."},{status:500});
 const revenue=(reservations.data??[]).reduce((s,r)=>s+Number(r.total_amount),0),cost=(expenses.data??[]).reduce((s,e)=>s+Number(e.amount),0);
 const byVehicle=(vehicles.data??[]).map(v=>{
  const income=(reservations.data??[]).filter(r=>r.vehicle_id===v.id).reduce((s,r)=>s+Number(r.total_amount),0);
  const expense=(expenses.data??[]).filter(e=>e.vehicle_id===v.id).reduce((s,e)=>s+Number(e.amount),0);
  return {vehicle_id:v.id,registration_number:v.registration_number,make:v.make,model:v.model,completed_rentals:(reservations.data??[]).filter(r=>r.vehicle_id===v.id).length,revenue:income,expenses:expense,operating_result:income-expense};
 }).filter(v=>v.completed_rentals||v.expenses>0).sort((a,b)=>b.operating_result-a.operating_result);
 const byCategory=Array.from(new Set((expenses.data??[]).map(e=>e.category))).map(category=>({category,total:(expenses.data??[]).filter(e=>e.category===category).reduce((s,e)=>s+Number(e.amount),0)}));
 return NextResponse.json({period:{from,to},currency_code:currencyCode,basis:"completed_reservations_minus_recorded_expenses",summary:{completed_rentals:reservations.data?.length??0,revenue,expenses:cost,operating_result:revenue-cost},by_vehicle:byVehicle,expenses_by_category:byCategory,limitations:["Receita baseada em alugueres concluídos, não equivale a recebimentos bancários reconciliados.","Despesas representam apenas os registos introduzidos no RentFlow.","Resultado operacional não inclui impostos, depreciações, financiamento ou custos não registados.","Registos noutras moedas são excluídos; não há conversão cambial automática neste relatório.","Listagem limitada aos primeiros 5.000 alugueres concluídos e 5.000 despesas do período."]});
}
