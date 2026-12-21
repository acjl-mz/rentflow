import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const allowed=new Set(["image/jpeg","image/png","application/pdf"]);
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const business=await getActiveBusiness();if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageReservations)return NextResponse.json({error:"Sem permissão para anexar evidências."},{status:403});
 const {id}=await params;if(!isUuid(id))return NextResponse.json({error:"Inspecção inválida."},{status:422});
 const {data:inspection,error:lookupError}=await supabase.from("rental_vehicle_inspections").select("id,contract_id,business_id").eq("id",id).eq("business_id",business.id).maybeSingle();
 if(lookupError||!inspection)return NextResponse.json({error:"Inspecção não encontrada."},{status:404});
 let form:FormData;try{form=await request.formData()}catch{return NextResponse.json({error:"Ficheiro inválido."},{status:400})}
 const file=form.get("file"),caption=form.get("caption");
 if(!(file instanceof File)||!allowed.has(file.type)||file.size<1||file.size>10*1024*1024||typeof caption!=="string"||caption.length>500)return NextResponse.json({error:"Anexe PDF/JPEG/PNG até 10 MB e uma legenda válida."},{status:422});
 const bytes=Buffer.from(await file.arrayBuffer());
 const signature=file.type==="application/pdf"?bytes.subarray(0,5).toString()==="%PDF-":file.type==="image/jpeg"?bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff:bytes[0]===0x89&&bytes.subarray(1,4).toString()==="PNG";
 if(!signature)return NextResponse.json({error:"O conteúdo do ficheiro não corresponde ao tipo declarado."},{status:415});
 const ext=file.type==="application/pdf"?"pdf":file.type==="image/png"?"png":"jpg";
 const path=`${business.id}/contracts/${inspection.contract_id}/inspections/${inspection.id}/${randomUUID()}.${ext}`;
 const {error:uploadError}=await supabase.storage.from("rentflow-vehicle-documents").upload(path,bytes,{contentType:file.type,upsert:false});
 if(uploadError)return NextResponse.json({error:"Não foi possível guardar a evidência."},{status:422});
 const hash=createHash("sha256").update(bytes).digest("hex");
 const {data,error:registerError}=await supabase.rpc("register_rental_inspection_evidence",{p_inspection_id:id,p_storage_path:path,p_media_type:file.type,p_size:file.size,p_sha256:hash,p_caption:caption});
 if(registerError||!data){await supabase.storage.from("rentflow-vehicle-documents").remove([path]);return NextResponse.json({error:"Não foi possível registar a evidência."},{status:422});}
 return NextResponse.json({evidence_id:data},{status:201});
}
