import { NextResponse, type NextRequest } from "next/server";
import { getOperationsContext } from "@/lib/operations/context";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx=await getOperationsContext();
  if(ctx.response) return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
  const {data,error}=await ctx.supabase.from("reservations").select("id,vehicle_id,customer_id,start_at,end_at,status,daily_rate,total_amount,currency_code,created_at,vehicles(registration_number,make,model),customers(full_name)").eq("business_id",ctx.business!.id).order("start_at",{ascending:true}).limit(250);
  if(error) return NextResponse.json({error:"Não foi possível carregar as reservas."},{status:500});
  return NextResponse.json({reservations:data??[]});
}

export async function POST(request:NextRequest) {
  const ctx=await getOperationsContext();
  if(ctx.response) return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
  let body:unknown; try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
  if(!body||typeof body!=="object"||Array.isArray(body)) return NextResponse.json({error:"Dados inválidos."},{status:422});
  const v=body as Record<string,unknown>;
  const vehicleId=typeof v.vehicle_id==="string"?v.vehicle_id:"";
  const customerId=typeof v.customer_id==="string"?v.customer_id:"";
  const startAt=typeof v.start_at==="string"?new Date(v.start_at):new Date(NaN);
  const endAt=typeof v.end_at==="string"?new Date(v.end_at):new Date(NaN);
  const rate=Number(v.daily_rate);
  const days=(endAt.getTime()-startAt.getTime())/86400000;
  if(!/^[0-9a-f-]{36}$/i.test(vehicleId)||!/^[0-9a-f-]{36}$/i.test(customerId)||!Number.isFinite(startAt.getTime())||!Number.isFinite(endAt.getTime())||days<=0||days>366||!Number.isFinite(rate)||rate<0) return NextResponse.json({error:"Verifique viatura, cliente, período e tarifa."},{status:422});
  const total=Math.ceil(days)*rate;
  const {data,error}=await ctx.supabase.from("reservations").insert({business_id:ctx.business!.id,created_by:ctx.user!.id,vehicle_id:vehicleId,customer_id:customerId,start_at:startAt.toISOString(),end_at:endAt.toISOString(),daily_rate:rate,total_amount:total,currency_code:"MZN",status:"pending"}).select("id,vehicle_id,customer_id,start_at,end_at,status,daily_rate,total_amount,currency_code").single();
  if(error) return NextResponse.json({error:error.code==="23P01"?"A viatura já tem uma reserva nesse período.":"Não foi possível criar a reserva."},{status:error.code==="23P01"?409:400});
  return NextResponse.json({reservation:data},{status:201});
}
