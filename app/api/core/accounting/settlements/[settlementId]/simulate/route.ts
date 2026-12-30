import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function POST(request:Request,{params}:{params:Promise<{settlementId:string}>}){
 const context=await createApiContext(request);if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!["owner","admin","finance"].includes(business.role))return NextResponse.json({error:"Sem permissão para simular liquidações."},{status:403});
 const {settlementId}=await params;if(!isUuid(settlementId))return NextResponse.json({error:"Liquidação inválida."},{status:422});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const value=body as Record<string,unknown>;
 if(Object.keys(value).some(k=>!["outcome","failure_code"].includes(k))||!["success","failure"].includes(String(value.outcome))||(value.failure_code!==undefined&&(typeof value.failure_code!=="string"||value.failure_code.length>120)))return NextResponse.json({error:"Resultado de simulação inválido."},{status:422});
 const {data,error}=await supabase.rpc("simulate_rental_settlement_attempt",{p_settlement_id:settlementId,p_outcome:value.outcome as string,p_failure_code:(value.failure_code as string|null|undefined)??null});
 if(error||!data)return NextResponse.json({error:error?.message??"Não foi possível simular a tentativa."},{status:error?.code==="42501"?403:422});
 return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store"}});
}
