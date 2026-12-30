import {NextResponse} from "next/server";
import {createApiContext} from "@/lib/auth/api-context";
import {getBusinessPermissions} from "@/lib/core/business-permissions";
import {calculateFinancialPerformance} from "@/lib/core/financial-performance";
export const dynamic="force-dynamic";
const validDate=(v:string|null)=>{if(!v||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+"T00:00:00.000Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;};
export async function GET(request:Request){
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canViewFinancials)return NextResponse.json({error:"Sem permissão para consultar indicadores financeiros."},{status:403});
 const currencyCode=business.currency_code;
 if(!currencyCode)return NextResponse.json({error:"A moeda do negócio não está configurada."},{status:409});
 const url=new URL(request.url),now=new Date(),from=url.searchParams.get("from")??new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString().slice(0,10),to=url.searchParams.get("to")??now.toISOString().slice(0,10);
 if(!validDate(from)||!validDate(to)||from>to)return NextResponse.json({error:"Período inválido."},{status:422});
 const endExclusive=new Date(Date.parse(to+"T00:00:00.000Z")+86400000).toISOString();
 const [reservations,expenses,vehicles,charges,settlements]=await Promise.all([
  supabase.from("reservations").select("id,vehicle_id,status,start_at,end_at,total_amount,currency_code").eq("business_id",business.id).in("status",["confirmed","completed"]).lt("start_at",endExclusive).gt("end_at",from+"T00:00:00.000Z").limit(5000),
  supabase.from("business_expenses").select("id,vehicle_id,category,amount,currency_code,expense_date").eq("business_id",business.id).gte("expense_date",from).lte("expense_date",to).is("deleted_at",null).limit(5000),
  supabase.from("vehicles").select("id,registration_number,make,model,status").eq("business_id",business.id).limit(2000),
  supabase.from("rental_charges").select("id,amount,currency_code,status,due_at").eq("business_id",business.id).in("status",["unpaid","partially_paid","paid"]).limit(5000),
  supabase.from("rental_settlements").select("id,beneficiary_id,amount,currency_code,status,created_at,settled_at").eq("business_id",business.id).not("settled_at","is",null).gte("settled_at",from+"T00:00:00.000Z").lt("settled_at",endExclusive).limit(5000)
 ]);
 const failure=[reservations,expenses,vehicles,charges,settlements].find(x=>x.error);
 if(failure)return NextResponse.json({error:"Não foi possível consolidar os indicadores financeiros."},{status:500});
 const beneficiaryIds=[...new Set((settlements.data??[]).map(s=>s.beneficiary_id))];
 const beneficiaryTypes=new Map<string,string>();
 if(beneficiaryIds.length){
  const result=await supabase.from("rental_financial_beneficiaries").select("id,beneficiary_type").eq("business_id",business.id).in("id",beneficiaryIds);
  if(result.error)return NextResponse.json({error:"Não foi possível identificar os beneficiários das liquidações."},{status:500});
  for(const beneficiary of result.data??[])beneficiaryTypes.set(beneficiary.id,beneficiary.beneficiary_type);
 }
 const chargeIds=(charges.data??[]).map(c=>c.id);
 let payments:Array<{id:string;charge_id:string;amount:number;currency_code:string;status:string;confirmed_at:string|null}>=[];
 if(chargeIds.length){
  const result=await supabase.from("rental_payment_transactions").select("id,charge_id,amount,currency_code,status,confirmed_at").eq("business_id",business.id).eq("status","confirmed").in("charge_id",chargeIds).limit(5000);
  if(result.error)return NextResponse.json({error:"Não foi possível reconciliar os pagamentos confirmados."},{status:500});
  payments=result.data??[];
 }
 const report=calculateFinancialPerformance({from,to,currencyCode,vehicles:vehicles.data??[],reservations:reservations.data??[],expenses:expenses.data??[],charges:charges.data??[],payments,settlements:(settlements.data??[]).map(s=>({...s,beneficiary_type:beneficiaryTypes.get(s.beneficiary_id)??"unknown"}))});
 return NextResponse.json(report,{headers:{"Cache-Control":"private, no-store"}});
}
