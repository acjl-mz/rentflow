import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
export const dynamic="force-dynamic";
export async function GET(){
 const s=await createClient();const {data:{user},error}=await s.auth.getUser();if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const b=await getActiveBusiness();if(!b)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 const {data,error:e}=await s.from("reservations").select("id,vehicle_id,customer_id,start_at,end_at,status,daily_rate_snapshot,billable_days,total_amount,currency_code,notes,vehicles(registration_number,make,model),customers(full_name)").eq("business_id",b.id).order("start_at",{ascending:false});
 if(e)return NextResponse.json({error:"Não foi possível consultar as reservas."},{status:500});
 return NextResponse.json({reservations:data??[],permissions:getBusinessPermissions(b.role)});
}
export async function POST(request:NextRequest){
 const s=await createClient();const {data:{user},error}=await s.auth.getUser();if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const b=await getActiveBusiness();if(!b)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(b.role).canManageReservations)return NextResponse.json({error:"Sem permissão para gerir reservas."},{status:403});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>;const allowed=["vehicle_id","customer_id","start_at","end_at","notes"];
 if(Object.keys(v).some(k=>!allowed.includes(k))||typeof v.vehicle_id!=="string"||typeof v.start_at!=="string"||typeof v.end_at!=="string")return NextResponse.json({error:"Dados da reserva inválidos."},{status:422});
 const start=new Date(v.start_at),end=new Date(v.end_at);if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start)return NextResponse.json({error:"O período da reserva é inválido."},{status:422});
 if(v.customer_id!==undefined&&v.customer_id!==null&&typeof v.customer_id!=="string")return NextResponse.json({error:"Cliente inválido."},{status:422});
 const {data:id,error:e}=await s.rpc("create_reservation",{p_business_id:b.id,p_vehicle_id:v.vehicle_id,p_customer_id:(v.customer_id as string|null|undefined)??null,p_start_at:start.toISOString(),p_end_at:end.toISOString(),p_notes:typeof v.notes==="string"?v.notes.slice(0,1000):null});
 if(e||!id){const code=e?.code;return NextResponse.json({error:code==="23P01"?"A viatura já tem uma reserva neste período.":code==="P0002"?"A viatura não está disponível.":code==="22023"?e?.message:"Não foi possível criar a reserva.",code:code??null},{status:code==="42501"?403:code==="23P01"?409:422})}
 const {data}=await s.from("reservations").select("id,vehicle_id,customer_id,start_at,end_at,status,daily_rate_snapshot,billable_days,total_amount,currency_code").eq("id",id).single();
 return NextResponse.json({reservation:data},{status:201});
}