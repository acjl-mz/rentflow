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
 const {data:extension,error:extensionError}=await ctx.supabase.from("reservation_extensions").select("id,reservation_id,requested_end_at,status").eq("business_id",ctx.business!.id).eq("id",extensionId).maybeSingle();
 if(extensionError||!extension)return NextResponse.json({error:"Pedido de extensão não encontrado."},{status:404});
 if(extension.status!=="requested")return NextResponse.json({error:"Este pedido já foi decidido."},{status:409});
 if(v.status==="approved"){
  const {data:reservation,error:reservationError}=await ctx.supabase.from("reservations").update({end_at:extension.requested_end_at}).eq("business_id",ctx.business!.id).eq("id",extension.reservation_id).not("status","in","(completed,cancelled)").select("id").maybeSingle();
  if(reservationError)return NextResponse.json({error:reservationError.code==="23P01"?"A extensão entra em conflito com outra reserva.":"Não foi possível aplicar a extensão."},{status:reservationError.code==="23P01"?409:400});
  if(!reservation)return NextResponse.json({error:"A reserva já não pode ser prolongada."},{status:409});
 }
 const note=typeof v.decision_note==="string"?v.decision_note.trim().slice(0,1000):null;
 const {data,error}=await ctx.supabase.from("reservation_extensions").update({status:v.status,decision_note:note,decided_by:ctx.user!.id,decided_at:new Date().toISOString()}).eq("business_id",ctx.business!.id).eq("id",extensionId).eq("status","requested").select("*").maybeSingle();
 if(error||!data)return NextResponse.json({error:"Não foi possível registar a decisão."},{status:409});
 return NextResponse.json({extension:data});
}
