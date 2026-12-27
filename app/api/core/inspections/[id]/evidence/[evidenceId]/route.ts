import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string;evidenceId:string}>}){
 const context=await createApiContext(_request);if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 const {id,evidenceId}=await params;if(!isUuid(id)||!isUuid(evidenceId))return NextResponse.json({error:"Evidência inválida."},{status:422});
 const {data}=await supabase.from("rental_inspection_evidence").select("storage_path").eq("id",evidenceId).eq("inspection_id",id).eq("business_id",business.id).maybeSingle();
 if(!data)return NextResponse.json({error:"Evidência não encontrada."},{status:404});
 const {data:signed,error:signedError}=await supabase.storage.from("rentflow-vehicle-documents").createSignedUrl(data.storage_path,120);
 if(signedError||!signed)return NextResponse.json({error:"Não foi possível abrir a evidência."},{status:422});
 return NextResponse.json({url:signed.signedUrl},{headers:{"Cache-Control":"no-store, private"}});
}
