import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function POST(request:Request,{params}:{params:Promise<{paymentId:string}>}){
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManagePayments)return NextResponse.json({error:"Sem permissão para lançar movimentos."},{status:403});
 const {paymentId}=await params;if(!isUuid(paymentId))return NextResponse.json({error:"Pagamento inválido."},{status:422});
 const {data,error}=await supabase.rpc("post_rental_payment_to_ledger",{p_payment_id:paymentId});
 if(error||!data)return NextResponse.json({error:error?.message??"Não foi possível lançar o movimento."},{status:error?.code==="42501"?403:422});
 return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store"}});
}
