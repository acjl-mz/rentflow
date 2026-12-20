import {NextResponse,type NextRequest} from "next/server";
import {getOperationsContext} from "@/lib/operations/context";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const ctx=await getOperationsContext();if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 const reservationId=request.nextUrl.searchParams.get("reservation_id");
 let query=ctx.supabase.from("reservation_extensions").select("id,reservation_id,requested_end_at,status,reason,decision_note,requested_by,decided_by,decided_at,created_at").eq("business_id",ctx.business!.id).order("created_at",{ascending:false}).limit(250);
 if(reservationId)query=query.eq("reservation_id",reservationId);
 const {data,error}=await query;
 if(error)return NextResponse.json({error:"Não foi possível carregar os pedidos de extensão."},{status:500});
 return NextResponse.json({extensions:data??[]});
}
export async function POST(request:NextRequest){
 const ctx=await getOperationsContext();if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>,reservationId=typeof v.reservation_id==="string"?v.reservation_id:"",requestedEnd=typeof v.requested_end_at==="string"?new Date(v.requested_end_at):new Date(NaN);
 if(!/^[0-9a-f-]{36}$/i.test(reservationId)||!Number.isFinite(requestedEnd.getTime()))return NextResponse.json({error:"Indique uma reserva e nova data final válidas."},{status:422});
 const {data:reservation,error:reservationError}=await ctx.supabase.from("reservations").select("id,end_at,status").eq("business_id",ctx.business!.id).eq("id",reservationId).maybeSingle();
 if(reservationError||!reservation)return NextResponse.json({error:"Reserva não encontrada."},{status:404});
 if(["completed","cancelled"].includes(reservation.status)||requestedEnd<=new Date(reservation.end_at))return NextResponse.json({error:"A extensão deve prolongar uma reserva ainda activa."},{status:422});
 const reason=typeof v.reason==="string"?v.reason.trim().slice(0,1000):null;
 const {data,error}=await ctx.supabase.from("reservation_extensions").insert({business_id:ctx.business!.id,reservation_id:reservationId,requested_end_at:requestedEnd.toISOString(),reason,requested_by:ctx.user!.id}).select("*").single();
 if(error)return NextResponse.json({error:"Não foi possível registar o pedido de extensão."},{status:400});
 return NextResponse.json({extension:data},{status:201});
}
