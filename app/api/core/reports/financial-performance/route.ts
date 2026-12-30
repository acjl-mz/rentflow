import {NextResponse} from "next/server";
import {createApiContext} from "@/lib/auth/api-context";
import {getBusinessPermissions} from "@/lib/core/business-permissions";
import {calculateFinancialPerformance} from "@/lib/core/financial-performance";

export const dynamic="force-dynamic";

const PAGE_SIZE=1000;
const MAX_REPORT_ROWS=50000;
const ID_BATCH_SIZE=250;

const validDate=(value:string|null)=>{
 if(!value||!/^\\d{4}-\\d{2}-\\d{2}$/.test(value))return false;
 const date=new Date(value+"T00:00:00.000Z");
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
};

async function fetchAll<T>(
 build:(from:number,to:number)=>PromiseLike<{data:T[]|null;error:{message:string}|null}>
):Promise<{data:T[]|null;error:{message:string}|null;limitExceeded:boolean}>{
 const rows:T[]=[];
 for(let offset=0;;offset+=PAGE_SIZE){
  const {data,error}=await build(offset,offset+PAGE_SIZE-1);
  if(error)return {data:null,error,limitExceeded:false};
  const page=data??[];
  if(rows.length+page.length>MAX_REPORT_ROWS)return {data:null,error:null,limitExceeded:true};
  rows.push(...page);
  if(page.length<PAGE_SIZE)return {data:rows,error:null,limitExceeded:false};
 }
}

async function fetchByIds<T>(
 ids:string[],
 build:(batch:string[],from:number,to:number)=>PromiseLike<{data:T[]|null;error:{message:string}|null}>
):Promise<{data:T[]|null;error:{message:string}|null;limitExceeded:boolean}>{
 const rows:T[]=[];
 for(let index=0;index<ids.length;index+=ID_BATCH_SIZE){
  const batch=ids.slice(index,index+ID_BATCH_SIZE);
  const result=await fetchAll<T>((from,to)=>build(batch,from,to));
  if(result.error||result.limitExceeded)return result;
  rows.push(...(result.data??[]));
  if(rows.length>MAX_REPORT_ROWS)return {data:null,error:null,limitExceeded:true};
 }
 return {data:rows,error:null,limitExceeded:false};
}

export async function GET(request:Request){
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canViewFinancials)return NextResponse.json({error:"Sem permissão para consultar indicadores financeiros."},{status:403});
 const currencyCode=business.currency_code;
 if(!currencyCode)return NextResponse.json({error:"A moeda do negócio não está configurada."},{status:409});

 const url=new URL(request.url),now=new Date();
 const from=url.searchParams.get("from")??new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString().slice(0,10);
 const to=url.searchParams.get("to")??now.toISOString().slice(0,10);
 if(!validDate(from)||!validDate(to)||from>to)return NextResponse.json({error:"Período inválido."},{status:422});
 const endExclusive=new Date(Date.parse(to+"T00:00:00.000Z")+86400000).toISOString();

 const [reservations,expenses,vehicles,charges,settlements]=await Promise.all([
  fetchAll((start,end)=>supabase.from("reservations").select("id,vehicle_id,status,start_at,end_at,total_amount,currency_code").eq("business_id",business.id).in("status",["confirmed","completed"]).lt("start_at",endExclusive).gt("end_at",from+"T00:00:00.000Z").order("id").range(start,end)),
  fetchAll((start,end)=>supabase.from("business_expenses").select("id,vehicle_id,category,amount,currency_code,expense_date").eq("business_id",business.id).gte("expense_date",from).lte("expense_date",to).is("deleted_at",null).order("id").range(start,end)),
  fetchAll((start,end)=>supabase.from("vehicles").select("id,registration_number,make,model,status").eq("business_id",business.id).order("id").range(start,end)),
  fetchAll((start,end)=>supabase.from("rental_charges").select("id,amount,currency_code,status,due_at").eq("business_id",business.id).in("status",["unpaid","partially_paid","paid"]).order("id").range(start,end)),
  fetchAll((start,end)=>supabase.from("rental_settlements").select("id,beneficiary_id,amount,currency_code,status,created_at,settled_at").eq("business_id",business.id).not("settled_at","is",null).gte("settled_at",from+"T00:00:00.000Z").lt("settled_at",endExclusive).order("id").range(start,end))
 ]);

 const collections=[reservations,expenses,vehicles,charges,settlements];
 if(collections.some(result=>result.limitExceeded))return NextResponse.json({error:"O volume de dados excede o limite seguro deste relatório. Reduza o período e tente novamente."},{status:413});
 if(collections.some(result=>result.error))return NextResponse.json({error:"Não foi possível consolidar os indicadores financeiros."},{status:500});

 const settlementRows=settlements.data??[];
 const beneficiaryIds=[...new Set(settlementRows.map(item=>item.beneficiary_id))];
 const beneficiaryResult=await fetchByIds(beneficiaryIds,(batch,start,end)=>supabase.from("rental_financial_beneficiaries").select("id,beneficiary_type").eq("business_id",business.id).in("id",batch).order("id").range(start,end));
 if(beneficiaryResult.limitExceeded)return NextResponse.json({error:"O volume de beneficiários excede o limite seguro deste relatório."},{status:413});
 if(beneficiaryResult.error)return NextResponse.json({error:"Não foi possível identificar os beneficiários das liquidações."},{status:500});
 const beneficiaryTypes=new Map<string,string>();
 for(const beneficiary of beneficiaryResult.data??[])beneficiaryTypes.set(beneficiary.id,beneficiary.beneficiary_type);

 const chargeIds=(charges.data??[]).map(item=>item.id);
 const paymentResult=await fetchByIds(chargeIds,(batch,start,end)=>supabase.from("rental_payment_transactions").select("id,charge_id,amount,currency_code,status,confirmed_at").eq("business_id",business.id).eq("status","confirmed").in("charge_id",batch).order("id").range(start,end));
 if(paymentResult.limitExceeded)return NextResponse.json({error:"O volume de pagamentos excede o limite seguro deste relatório. Reduza o período e tente novamente."},{status:413});
 if(paymentResult.error)return NextResponse.json({error:"Não foi possível reconciliar os pagamentos confirmados."},{status:500});

 const report=calculateFinancialPerformance({
  from,to,currencyCode,
  vehicles:vehicles.data??[],
  reservations:reservations.data??[],
  expenses:expenses.data??[],
  charges:charges.data??[],
  payments:paymentResult.data??[],
  settlements:settlementRows.map(item=>({...item,beneficiary_type:beneficiaryTypes.get(item.beneficiary_id)??"unknown"}))
 });
 return NextResponse.json(report,{headers:{"Cache-Control":"private, no-store"}});
}
