import { NextResponse } from "next/server";
import { createPrivateClient } from "@/lib/supabase/private";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{token:string}>}){
 const {token}=await params;
 if(!/^[a-f0-9]{64}$/.test(token))return NextResponse.json({status:"not_found",notice:"Certificado não encontrado."},{status:404,headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"}});
 const supabase=await createClient();
 const {data,error}=await supabase.rpc("verify_rental_contract_certificate",{p_token:token});
 if(error||!data)return NextResponse.json({status:"not_found",notice:"Certificado não encontrado."},{status:404,headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"}});
 return NextResponse.json(data,{headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"}});
}