import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic = "force-dynamic";
const roles=["owner","admin","manager","finance"];
export async function GET(request:Request){
 const c=await createApiContext(request);if(!c.ok)return NextResponse.json({error:c.error},{status:c.status});
 const b=c.business;if(!b)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!roles.includes(b.role))return NextResponse.json({error:"Sem permissão para consultar pagamentos."},{status:403});
 const {data:charges,error}=await c.supabase.from("rental_charges").select("*").eq("business_id",b.id).order("created_at",{ascending:false});
 if(error)return NextResponse.json({error:"Não foi possível consultar cobranças."},{status:500});
 const ids=(charges??[]).map(x=>x.id);
 const [payments,distributions,rules]=await Promise.all([
  ids.length?c.supabase.from("rental_payment_transactions").select("*").eq("business_id",b.id).in("charge_id",ids).order("created_at",{ascending:false}):Promise.resolve({data:[],error:null}),
  ids.length?c.supabase.from("rental_payment_distributions").select("*").eq("business_id",b.id).in("charge_id",ids):Promise.resolve({data:[],error:null}),
  c.supabase.from("rental_distribution_rules").select("*").eq("business_id",b.id).order("valid_from",{ascending:false})
 ]);
 if(payments.error||distributions.error||rules.error)return NextResponse.json({error:"Não foi possível carregar detalhe financeiro."},{status:500});
 return NextResponse.json({charges:(charges??[]).map(ch=>({...ch,payments:(payments.data??[]).filter(p=>p.charge_id===ch.id).map(p=>({...p,distributions:(distributions.data??[]).filter(d=>d.payment_transaction_id===p.id)}))})),rules:rules.data??[]},{headers:{"Cache-Control":"private,no-store"}});
}
export async function POST(request:NextRequest){
 const c=await createApiContext(request);if(!c.ok)return NextResponse.json({error:c.error},{status:c.status});
 const b=c.business;if(!b)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!roles.includes(b.role))return NextResponse.json({error:"Sem permissão para criar cobranças."},{status:403});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>;
 if(Object.keys(v).some(k=>!["contract_id","charge_type","description","amount","due_at"].includes(k))||typeof v.contract_id!=="string"||!isUuid(v.contract_id)||
  !["rental","extension","additional","guarantee"].includes(String(v.charge_type))||typeof v.description!=="string"||v.description.trim().length<3||v.description.length>500||
  typeof v.amount!=="number"||!Number.isFinite(v.amount)||v.amount<=0||(v.due_at!==undefined&&v.due_at!==null&&(typeof v.due_at!=="string"||Number.isNaN(Date.parse(v.due_at)))))
  return NextResponse.json({error:"Dados da cobrança inválidos."},{status:422});
 const {data,error}=await c.supabase.rpc("create_rental_charge",{p_business_id:b.id,p_contract_id:v.contract_id,p_charge_type:v.charge_type as string,p_description:v.description.trim(),p_amount:v.amount,p_due_at:(v.due_at as string|null|undefined)??null});
 if(error||!data)return NextResponse.json({error:error?.message??"Não foi possível criar cobrança."},{status:error?.code==="42501"?403:422});
 return NextResponse.json({charge_id:data},{status:201,headers:{"Cache-Control":"private,no-store"}});
}
