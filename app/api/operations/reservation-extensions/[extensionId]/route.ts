import {NextResponse,type NextRequest} from "next/server";
import {getOperationsContext} from "@/lib/operations/context";
export const dynamic="force-dynamic";
export async function PATCH(request:NextRequest,{params}:{params:Promise<{extensionId:string}>}){
 const ctx=await getOperationsContext();if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 if(!["owner","admin","manager"].includes(ctx.business!.role))return NextResponse.json({error:"Sem permissão para decidir extensões."},{status:403});
 const {extensionId}=await params;let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>;
 if(v.status!=="approved"&&v.status!=="rejected")return NextResponse.json({error:"Decisão inválida."},{status:422});
 const {data,error}=await ctx.supabase.rpc("decide_reservation_extension",{
  p_business_id:ctx.business!.id,
  p_extension_id:extensionId,
  p_status:v.status,
  p_decision_note:typeof v.decision_note==="string"?v.decision_note.trim().slice(0,1000):null
 });
 if(error)return NextResponse.json({error:error.code==="23P01"?"A extensão entra em conflito com outra reserva.":error.message||"Não foi possível registar a decisão."},{status:error.code==="23P01"?409:400});
 return NextResponse.json({extension:data});
}
