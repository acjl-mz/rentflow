import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManagePayments)return NextResponse.json({error:"Sem permissão para consultar a carteira contabilística."},{status:403});
 const {data,error}=await supabase.rpc("get_rental_accounting_workspace",{p_business_id:business.id});
 if(error||!data)return NextResponse.json({error:"Não foi possível carregar a carteira contabilística."},{status:error?.code==="42501"?403:500});
 return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store"}});
}
