import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const business=await getActiveBusiness();if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageContracts)return NextResponse.json({error:"Sem permissão para emitir certificado."},{status:403});
 const {id}=await params;if(!isUuid(id))return NextResponse.json({error:"Contrato inválido."},{status:422});
 const {data:contract,error:lookupError}=await supabase.from("rental_contracts").select("id").eq("id",id).eq("business_id",business.id).maybeSingle();
 if(lookupError)return NextResponse.json({error:"Não foi possível consultar o contrato."},{status:500});
 if(!contract)return NextResponse.json({error:"Contrato não encontrado."},{status:404});
 const configuredOrigin=process.env.NEXT_PUBLIC_APP_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null);
 if(!configuredOrigin)return NextResponse.json({error:"Domínio público de verificação não configurado."},{status:503,headers:{"Cache-Control":"no-store"}});
 let origin:string;
 try{
  const parsed=new URL(configuredOrigin);
  if(parsed.username||parsed.password||parsed.pathname!=="/"||parsed.search||parsed.hash||
    (parsed.protocol!=="https:"&&!(process.env.NODE_ENV!=="production"&&parsed.protocol==="http:"&&["localhost","127.0.0.1"].includes(parsed.hostname))))
   throw new Error("Invalid public origin");
  origin=parsed.origin;
 }catch{
  return NextResponse.json({error:"Domínio público de verificação inválido."},{status:503,headers:{"Cache-Control":"no-store"}});
 }
 const {data:token,error:issueError}=await supabase.rpc("issue_rental_contract_certificate",{p_contract_id:id});
 if(issueError||!token)return NextResponse.json({error:"Não foi possível emitir a verificação."},{status:issueError?.code==="42501"?403:422});
 return NextResponse.json({url:origin+"/verify/"+token},{status:201,headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
}
export async function DELETE(_request:Request,{params}:{params:Promise<{id:string}>}){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const business=await getActiveBusiness();if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageContracts)return NextResponse.json({error:"Sem permissão para revogar certificado."},{status:403});
 const {id}=await params;if(!isUuid(id))return NextResponse.json({error:"Contrato inválido."},{status:422});
 const {data,error:revokeError}=await supabase.rpc("revoke_rental_contract_certificate",{p_contract_id:id});
 if(revokeError)return NextResponse.json({error:"Não foi possível revogar o certificado."},{status:422});
 return NextResponse.json({revoked:Boolean(data)},{headers:{"Cache-Control":"no-store"}});
}