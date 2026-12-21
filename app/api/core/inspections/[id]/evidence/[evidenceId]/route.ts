import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string;evidenceId:string}>}){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const business=await getActiveBusiness();if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 const {id,evidenceId}=await params;if(!isUuid(id)||!isUuid(evidenceId))return NextResponse.json({error:"Evidência inválida."},{status:422});
 const {data}=await supabase.from("rental_inspection_evidence").select("storage_path").eq("id",evidenceId).eq("inspection_id",id).eq("business_id",business.id).maybeSingle();
 if(!data)return NextResponse.json({error:"Evidência não encontrada."},{status:404});
 const {data:signed,error:signedError}=await supabase.storage.from("rentflow-vehicle-documents").createSignedUrl(data.storage_path,120);
 if(signedError||!signed)return NextResponse.json({error:"Não foi possível abrir a evidência."},{status:422});
 return NextResponse.json({url:signed.signedUrl},{headers:{"Cache-Control":"no-store, private"}});
}
