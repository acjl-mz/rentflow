import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { createPrivateClient } from "@/lib/supabase/private";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function GET(_request:Request,{params}:{params:Promise<{paymentId:string}>}){
 const c=await createApiContext(_request);if(!c.ok)return NextResponse.json({error:c.error},{status:c.status});
 const b=c.business;if(!b)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!["owner","admin","manager","finance"].includes(b.role))return NextResponse.json({error:"Sem permissão para consultar comprovativos."},{status:403});
 const {paymentId}=await params;if(!isUuid(paymentId))return NextResponse.json({error:"Pagamento inválido."},{status:422});
 const {data:proof,error}=await c.supabase.from("rental_payment_proofs").select("storage_bucket,storage_path,media_type,uploaded_at").eq("business_id",b.id).eq("payment_transaction_id",paymentId).maybeSingle();
 if(error||!proof)return NextResponse.json({error:"Comprovativo não encontrado."},{status:404});
 try{const s=createPrivateClient();const {data,error:signedError}=await s.storage.from(proof.storage_bucket).createSignedUrl(proof.storage_path,120);
  if(signedError||!data)return NextResponse.json({error:"Não foi possível abrir comprovativo."},{status:503});
  return NextResponse.json({url:data.signedUrl,media_type:proof.media_type,uploaded_at:proof.uploaded_at},{headers:{"Cache-Control":"private,no-store"}});
 }catch{return NextResponse.json({error:"Serviço de documentos indisponível."},{status:503});}
}
