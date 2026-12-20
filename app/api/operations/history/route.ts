import {NextResponse} from "next/server";
import {getOperationsContext} from "@/lib/operations/context";
export const dynamic="force-dynamic";
export async function GET(){
 const ctx=await getOperationsContext();if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 const {data,error}=await ctx.supabase.from("audit_events").select("id,action,entity_type,entity_id,occurred_at,metadata").eq("business_id",ctx.business!.id).in("entity_type",["vehicles","vehicle_documents","customers","reservations","reservation_extensions"]).order("occurred_at",{ascending:false}).limit(100);
 if(error)return NextResponse.json({error:"Não foi possível carregar o histórico operacional."},{status:500});
 return NextResponse.json({events:data??[]});
}
