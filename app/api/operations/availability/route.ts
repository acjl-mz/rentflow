import {NextResponse,type NextRequest} from "next/server";
import {getOperationsContext} from "@/lib/operations/context";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const ctx=await getOperationsContext();if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 const from=request.nextUrl.searchParams.get("from"),to=request.nextUrl.searchParams.get("to");
 const start=from?new Date(from):new Date(new Date().getFullYear(),new Date().getMonth(),1);
 const end=to?new Date(to):new Date(new Date().getFullYear(),new Date().getMonth()+1,1);
 if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start||end.getTime()-start.getTime()>93*86400000)return NextResponse.json({error:"Período inválido (máximo 93 dias)."}, {status:422});
 const {data,error}=await ctx.supabase.from("reservations").select("id,vehicle_id,customer_id,start_at,end_at,status,vehicles(registration_number,make,model),customers(full_name)").eq("business_id",ctx.business!.id).lt("start_at",end.toISOString()).gt("end_at",start.toISOString()).not("status","in","(cancelled,completed)").order("start_at",{ascending:true}).limit(1000);
 if(error)return NextResponse.json({error:"Não foi possível carregar a disponibilidade."},{status:500});
 return NextResponse.json({reservations:data??[]});
}
