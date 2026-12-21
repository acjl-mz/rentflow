import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
 const supabase=await createClient(); const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const business=await getActiveBusiness(); if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 const {id}=await params;if(!isUuid(id))return NextResponse.json({error:"Contrato inválido."},{status:422});
 const {data,error:queryError}=await supabase.from("rental_vehicle_inspections").select("*,rental_inspection_evidence(*),rental_inspection_reviews(*),rental_inspection_revisions(*)").eq("contract_id",id).eq("business_id",business.id).order("recorded_at",{ascending:true});
 if(queryError)return NextResponse.json({error:"Não foi possível consultar as inspecções."},{status:500});
 const now=Date.now();
 const inspections=(data??[]).map(item=>({...item,
  status:item.status==="review_requested"&&item.review_deadline&&Date.parse(item.review_deadline)<=now?"review_expired":item.status,
  rental_inspection_reviews:(item.rental_inspection_reviews??[]).map(review=>({...review,status:review.status==="open"&&Date.parse(review.deadline_at)<=now?"expired":review.status}))
 }));
 return NextResponse.json({inspections});
}

export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const business=await getActiveBusiness();if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageReservations)return NextResponse.json({error:"Sem permissão para registar inspecções."},{status:403});
 const {id}=await params;if(!isUuid(id))return NextResponse.json({error:"Contrato inválido."},{status:422});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>;
 if(Object.keys(v).some(k=>!["type","odometer_km","fuel_percent","checklist","notes"].includes(k))||!["handover","return"].includes(String(v.type))||!Number.isInteger(v.odometer_km)||Number(v.odometer_km)<0||!Number.isInteger(v.fuel_percent)||Number(v.fuel_percent)<0||Number(v.fuel_percent)>100||!v.checklist||typeof v.checklist!=="object"||Array.isArray(v.checklist)||(v.notes!==undefined&&typeof v.notes!=="string"))return NextResponse.json({error:"Dados de inspecção inválidos."},{status:422});
 const {data,error:saveError}=await supabase.rpc("record_rental_vehicle_inspection",{p_contract_id:id,p_type:v.type as string,p_odometer:Number(v.odometer_km),p_fuel:Number(v.fuel_percent),p_checklist:v.checklist as import('@/lib/supabase/database.types').Json,p_notes:typeof v.notes==="string"?v.notes:null});
 if(saveError||!data)return NextResponse.json({error:saveError?.message||"Não foi possível guardar a inspecção."},{status:422});
 return NextResponse.json({inspection_id:data},{status:201});
}
