import { NextResponse,type NextRequest } from "next/server";
import { getOperationsContext } from "@/lib/operations/context";
export const dynamic="force-dynamic";
export async function PATCH(request:NextRequest,{params}:{params:Promise<{customerId:string}>}) {
 const ctx=await getOperationsContext();if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 const {customerId}=await params;let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>,const update: {full_name?:string;phone?:string|null;email?:string|null;status?:string}={};
 if(typeof v.full_name==="string"&&v.full_name.trim().length>=2&&v.full_name.trim().length<=160)update.full_name=v.full_name.trim();
 if(typeof v.phone==="string"||v.phone===null)update.phone=typeof v.phone==="string"?v.phone.trim()||null:null;
 if(typeof v.email==="string"||v.email===null){const e=typeof v.email==="string"?v.email.trim().toLowerCase():null;if(e&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)||e.length>254))return NextResponse.json({error:"Email inválido."},{status:422});update.email=e||null;}
 if(typeof v.status==="string"&&["active","inactive","blocked"].includes(v.status))update.status=v.status;
 if(!Object.keys(update).length)return NextResponse.json({error:"Nenhuma alteração válida."},{status:422});
 const {data,error}=await ctx.supabase.from("customers").update(update).eq("business_id",ctx.business!.id).eq("id",customerId).select("id,full_name,phone,email,status,updated_at").maybeSingle();
 if(error)return NextResponse.json({error:"Não foi possível actualizar o cliente."},{status:400});
 if(!data)return NextResponse.json({error:"Cliente não encontrado."},{status:404});
 return NextResponse.json({customer:data});
}
