import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function POST(request:Request,{params}:{params:Promise<{settlementId:string}>}){
 const context=await createApiContext(request);if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!["owner","admin","finance"].includes(business.role))return NextResponse.json({error:"Sem permissão para reconciliar liquidações."},{status:403});
 const {settlementId}=await params;if(!isUuid(settlementId))return NextResponse.json({error:"Liquidação inválida."},{status:422});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>;
 if(Object.keys(v).some(k=>!["observed_amount","external_reference","notes","idempotency_key"].includes(k))||typeof v.observed_amount!=="number"||!Number.isFinite(v.observed_amount)||v.observed_amount<0||typeof v.idempotency_key!=="string"||v.idempotency_key.trim().length<8||v.idempotency_key.length>160||(v.external_reference!==undefined&&typeof v.external_reference!=="string")||(v.notes!==undefined&&typeof v.notes!=="string"))return NextResponse.json({error:"Dados de reconciliação inválidos."},{status:422});
 const {data,error}=await supabase.rpc("reconcile_rental_settlement",{p_settlement_id:settlementId,p_observed_amount:v.observed_amount,p_external_reference:(v.external_reference as string|null|undefined)??null,p_notes:(v.notes as string|null|undefined)??null,p_idempotency_key:v.idempotency_key});
 if(error||!data)return NextResponse.json({error:error?.message??"Não foi possível reconciliar a liquidação."},{status:error?.code==="42501"?403:422});
 return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store"}});
}
