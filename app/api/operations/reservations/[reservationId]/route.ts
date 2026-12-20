import { NextResponse,type NextRequest } from "next/server";
import { getOperationsContext } from "@/lib/operations/context";
export const dynamic="force-dynamic";
export async function PATCH(request:NextRequest,{params}:{params:Promise<{reservationId:string}>}) {
 const ctx=await getOperationsContext();if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 const {reservationId}=await params;let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>,const update: {status?:string;notes?:string|null;start_at?:string;end_at?:string}={};
 if(typeof v.status==="string"&&["draft","pending","confirmed","active","completed","cancelled"].includes(v.status))update.status=v.status;
 if(typeof v.notes==="string"||v.notes===null)update.notes=v.notes;
 if(typeof v.start_at==="string"&&Number.isFinite(Date.parse(v.start_at)))update.start_at=new Date(v.start_at).toISOString();
 if(typeof v.end_at==="string"&&Number.isFinite(Date.parse(v.end_at)))update.end_at=new Date(v.end_at).toISOString();
 if(!Object.keys(update).length)return NextResponse.json({error:"Nenhuma alteração válida."},{status:422});
 const {data,error}=await ctx.supabase.from("reservations").update(update).eq("business_id",ctx.business!.id).eq("id",reservationId).select("id,status,start_at,end_at,updated_at").maybeSingle();
 if(error)return NextResponse.json({error:error.code==="23P01"?"A viatura já tem outra reserva nesse período.":"Não foi possível actualizar a reserva."},{status:error.code==="23P01"?409:400});
 if(!data)return NextResponse.json({error:"Reserva não encontrada."},{status:404});
 return NextResponse.json({reservation:data});
}
