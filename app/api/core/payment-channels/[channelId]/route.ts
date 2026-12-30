import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function PATCH(request:Request,{params}:{params:Promise<{channelId:string}>}){
 const c=await createApiContext(request);if(!c.ok)return NextResponse.json({error:c.error},{status:c.status});
 if(!c.business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!["owner","admin"].includes(c.business.role))return NextResponse.json({error:"Sem permissão."},{status:403});
 const {channelId}=await params;if(!isUuid(channelId))return NextResponse.json({error:"Canal inválido."},{status:422});
 let b:unknown;try{b=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!b||typeof b!=="object"||Array.isArray(b))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=b as Record<string,unknown>;if(Object.keys(v).length!==1||typeof v.is_active!=="boolean")return NextResponse.json({error:"Estado inválido."},{status:422});
 const {data,error}=await c.supabase.from("rental_business_payment_channels").update({is_active:v.is_active,updated_at:new Date().toISOString()}).eq("id",channelId).eq("business_id",c.business.id).select("id,is_active").single();
 if(error||!data)return NextResponse.json({error:"Canal não encontrado ou não actualizado."},{status:422});
 return NextResponse.json({channel:data},{headers:{"Cache-Control":"private,no-store"}});
}
