import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
export const dynamic="force-dynamic";
const types=["mpesa","emola","mkesh","bank"];
export async function POST(request:Request){
 const c=await createApiContext(request);if(!c.ok)return NextResponse.json({error:c.error},{status:c.status});
 if(!c.business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!["owner","admin"].includes(c.business.role))return NextResponse.json({error:"Sem permissão."},{status:403});
 let b:unknown;try{b=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!b||typeof b!=="object"||Array.isArray(b))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=b as Record<string,unknown>,allowed=["channel_type","label","account_name","account_number","bank_name","branch_name","instructions","display_order"];
 if(Object.keys(v).some(k=>!allowed.includes(k))||!types.includes(String(v.channel_type))||
 typeof v.label!=="string"||v.label.trim().length<2||v.label.length>100||
 typeof v.account_name!=="string"||v.account_name.trim().length<2||v.account_name.length>160||
 typeof v.account_number!=="string"||v.account_number.trim().length<3||v.account_number.length>120||
 (v.bank_name!==undefined&&v.bank_name!==null&&typeof v.bank_name!=="string")||
 (v.branch_name!==undefined&&v.branch_name!==null&&typeof v.branch_name!=="string")||
 (v.instructions!==undefined&&typeof v.instructions!=="string")||
 (v.display_order!==undefined&&(!Number.isInteger(v.display_order)||Number(v.display_order)<0)))
 return NextResponse.json({error:"Dados do canal inválidos."},{status:422});
 const {data,error}=await c.supabase.from("rental_business_payment_channels").insert({business_id:c.business.id,channel_type:v.channel_type as string,label:(v.label as string).trim(),account_name:(v.account_name as string).trim(),account_number:(v.account_number as string).trim(),bank_name:(v.bank_name as string|null|undefined)??null,branch_name:(v.branch_name as string|null|undefined)??null,instructions:((v.instructions as string|undefined)??"").trim(),display_order:(v.display_order as number|undefined)??0,created_by:c.user.id}).select("id,channel_type,label,account_name,account_number,bank_name,branch_name,instructions,is_active,display_order").single();
 if(error||!data)return NextResponse.json({error:"Não foi possível registar o canal."},{status:422});
 return NextResponse.json({channel:data},{status:201});
}
