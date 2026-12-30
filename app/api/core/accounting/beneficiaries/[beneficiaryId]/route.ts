import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function PATCH(request:Request,{params}:{params:Promise<{beneficiaryId:string}>}){
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!["owner","admin"].includes(business.role))return NextResponse.json({error:"Apenas proprietário ou administrador pode verificar beneficiários."},{status:403});
 const {beneficiaryId}=await params;if(!isUuid(beneficiaryId))return NextResponse.json({error:"Beneficiário inválido."},{status:422});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const value=body as Record<string,unknown>;
 if(Object.keys(value).some(k=>!["status","note"].includes(k))||!["verified","rejected","pending"].includes(String(value.status))||(value.note!==undefined&&(typeof value.note!=="string"||value.note.length>1000)))return NextResponse.json({error:"Estado ou observação inválidos."},{status:422});
 const {data,error}=await supabase.rpc("verify_rental_financial_beneficiary",{p_beneficiary_id:beneficiaryId,p_status:value.status as string,p_note:(value.note as string|null|undefined)??null});
 if(error||!data)return NextResponse.json({error:error?.message??"Não foi possível actualizar o beneficiário."},{status:error?.code==="42501"?403:422});
 return NextResponse.json({beneficiary_id:data});
}
