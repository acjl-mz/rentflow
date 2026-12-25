import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function PATCH(request:Request,{params}:{params:Promise<{paymentId:string}>}){
 const c=await createApiContext(request);if(!c.ok)return NextResponse.json({error:c.error},{status:c.status});
 const b=c.business;if(!b)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!["owner","admin","manager","finance"].includes(b.role))return NextResponse.json({error:"Sem permissão para validar pagamentos."},{status:403});
 const {paymentId}=await params;if(!isUuid(paymentId))return NextResponse.json({error:"Pagamento inválido."},{status:422});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>;
 if(Object.keys(v).some(k=>!["status","rejection_reason"].includes(k))||!["confirmed","rejected"].includes(String(v.status))||
  (v.status==="rejected"&&(typeof v.rejection_reason!=="string"||v.rejection_reason.trim().length<5)))
  return NextResponse.json({error:"Decisão de pagamento inválida."},{status:422});
 const {data,error}=await c.supabase.rpc("review_rental_payment",{p_payment_id:paymentId,p_status:v.status as string,p_rejection_reason:typeof v.rejection_reason==="string"?v.rejection_reason.trim():null});
 if(error||!data)return NextResponse.json({error:error?.message??"Não foi possível rever pagamento."},{status:error?.code==="42501"?403:422});
 return NextResponse.json({payment_id:data,status:v.status},{headers:{"Cache-Control":"private,no-store"}});
}
