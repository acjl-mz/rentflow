import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function POST(request:Request,{params}:{params:Promise<{paymentId:string}>}){
 const c=await createApiContext(request);if(!c.ok)return NextResponse.json({error:c.error},{status:c.status});
 const b=c.business;if(!b)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!["owner","admin","manager","finance"].includes(b.role))return NextResponse.json({error:"Sem permissão para calcular distribuição."},{status:403});
 const {paymentId}=await params;if(!isUuid(paymentId))return NextResponse.json({error:"Pagamento inválido."},{status:422});
 const {data,error}=await c.supabase.rpc("calculate_rental_payment_distribution",{p_payment_id:paymentId});
 if(error||!data)return NextResponse.json({error:error?.message??"Não foi possível calcular distribuição."},{status:error?.code==="42501"?403:422});
 return NextResponse.json({distributions:data},{headers:{"Cache-Control":"private,no-store"}});
}
