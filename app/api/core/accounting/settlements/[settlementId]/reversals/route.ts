import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function POST(request:Request,{params}:{params:Promise<{settlementId:string}>}){
 const context=await createApiContext(request);if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!["owner","admin","finance"].includes(business.role))return NextResponse.json({error:"Sem permissão para registar reversões."},{status:403});
 const {settlementId}=await params;if(!isUuid(settlementId))return NextResponse.json({error:"Liquidação inválida."},{status:422});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>;
 if(Object.keys(v).some(k=>!["amount","reason","idempotency_key"].includes(k))||typeof v.amount!=="number"||!Number.isFinite(v.amount)||v.amount<=0||typeof v.reason!=="string"||v.reason.trim().length<5||v.reason.length>1000||typeof v.idempotency_key!=="string"||v.idempotency_key.trim().length<8||v.idempotency_key.length>160)return NextResponse.json({error:"Dados de reversão inválidos."},{status:422});
 const {data,error}=await supabase.rpc("record_rental_settlement_reversal",{p_settlement_id:settlementId,p_amount:v.amount,p_reason:v.reason,p_idempotency_key:v.idempotency_key});
 if(error||!data)return NextResponse.json({error:error?.message??"Não foi possível registar a reversão."},{status:error?.code==="42501"?403:422});
 return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store"}});
}
