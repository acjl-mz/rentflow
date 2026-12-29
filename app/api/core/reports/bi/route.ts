import {NextResponse} from "next/server";
import {createApiContext} from "@/lib/auth/api-context";
import {getBusinessPermissions} from "@/lib/core/business-permissions";
import {calculateBusinessIntelligence} from "@/lib/core/business-intelligence";
import {csvResponse} from "@/lib/core/csv-export";
export const dynamic="force-dynamic";
const validDate=(value:string|null)=>{
 if(!value||! /^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+"T00:00:00.000Z");
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
};
export async function GET(request:Request){
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canViewFinancials)return NextResponse.json({error:"Sem permissão para consultar Business Intelligence."},{status:403});
 if(!business.currency_code)return NextResponse.json({error:"A moeda do negócio não está configurada."},{status:409});
 const url=new URL(request.url),now=new Date();
 const defaultFrom=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString().slice(0,10);
 const defaultTo=now.toISOString().slice(0,10);
 const from=url.searchParams.get("from")??defaultFrom,to=url.searchParams.get("to")??defaultTo;
 if(!validDate(from)||!validDate(to)||from>to)return NextResponse.json({error:"Período inválido."},{status:422});
 const startAt=from+"T00:00:00.000Z";
 const endExclusive=new Date(Date.parse(to+"T00:00:00.000Z")+86_400_000).toISOString();
 const [reservations,expenses,vehicles,charges]=await Promise.all([
  supabase.from("reservations").select("id,vehicle_id,status,start_at,end_at,total_amount,billable_days")
   .eq("business_id",business.id).in("status",["pending","confirmed","cancelled","completed"])
   .lt("start_at",endExclusive).gt("end_at",startAt).limit(5000),
  supabase.from("business_expenses").select("vehicle_id,category,amount")
   .eq("business_id",business.id).eq("currency_code",business.currency_code).gte("expense_date",from).lte("expense_date",to).limit(5000),
  supabase.from("vehicles").select("id,registration_number,make,model,status").eq("business_id",business.id).limit(2000),
  supabase.from("rental_charges").select("id,amount").eq("business_id",business.id).eq("currency_code",business.currency_code)
   .in("status",["unpaid","partially_paid"]).lt("due_at",now.toISOString()).limit(5000)
 ]);
 const failed=[reservations,expenses,vehicles,charges].find(result=>result.error);
 if(failed)return NextResponse.json({error:"Não foi possível consolidar os indicadores do negócio."},{status:500});
 const chargeIds=(charges.data??[]).map(charge=>charge.id);
 let payments:Array<{charge_id:string;amount:number}>=[];
 if(chargeIds.length){
  const result=await supabase.from("rental_payment_transactions").select("charge_id,amount")
   .eq("business_id",business.id).eq("status","confirmed").in("charge_id",chargeIds).limit(5000);
  if(result.error)return NextResponse.json({error:"Não foi possível reconciliar as cobranças em atraso."},{status:500});
  payments=result.data??[];
 }
 const report=calculateBusinessIntelligence({
  from,to,currencyCode:business.currency_code,vehicles:vehicles.data??[],
  reservations:reservations.data??[],expenses:expenses.data??[],overdueCharges:charges.data??[],confirmedPayments:payments
 });
 if(url.searchParams.get("format")==="csv"){
  const rows:Array<Array<unknown>>=[
   ["RentFlow — Business Intelligence"],["Período",from,to],["Moeda",business.currency_code],
   ["Indicador","Valor"],...Object.entries(report.summary).map(([key,value])=>[key,value]),
   [],["Viatura","Dias alugados","Dias sem reserva (estimativa)","Utilização (%)"],
   ...report.by_vehicle.map(vehicle=>[vehicle.registration_number,vehicle.rented_days,vehicle.idle_days,vehicle.utilization_percent]),
   [],["Categoria de despesa","Total",business.currency_code],
   ...report.expenses_by_category.map(row=>[row.category,row.total,business.currency_code]),
   [],["Critérios e limitações"],...report.limitations.map(item=>[item])
  ];
  return csvResponse(rows,"rentflow-bi-"+from+"-"+to+".csv");
 }
 return NextResponse.json(report,{headers:{"Cache-Control":"private, no-store"}});
}
