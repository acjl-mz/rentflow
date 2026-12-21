import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const business=await getActiveBusiness();if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageReservations)return NextResponse.json({error:"Sem permissão para finalizar revisões."},{status:403});
 const {id}=await params;if(!isUuid(id))return NextResponse.json({error:"Inspecção inválida."},{status:422});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>;
 if(Object.keys(v).some(k=>!["odometer_km","fuel_percent","checklist","notes","resolution"].includes(k))||!Number.isInteger(v.odometer_km)||Number(v.odometer_km)<0||!Number.isInteger(v.fuel_percent)||Number(v.fuel_percent)<0||Number(v.fuel_percent)>100||!v.checklist||typeof v.checklist!=="object"||Array.isArray(v.checklist)||typeof v.resolution!=="string"||v.resolution.trim().length<5)return NextResponse.json({error:"Dados de revisão inválidos."},{status:422});
 const {data,error:saveError}=await supabase.rpc("finalize_rental_inspection_review",{p_inspection_id:id,p_odometer:Number(v.odometer_km),p_fuel:Number(v.fuel_percent),p_checklist:v.checklist as import('@/lib/supabase/database.types').Json,p_notes:typeof v.notes==="string"?v.notes:null,p_resolution:v.resolution.trim()});
 if(saveError)return NextResponse.json({error:"Não foi possível finalizar a revisão."},{status:422});
 if(!data)return NextResponse.json({error:"O prazo de 48 horas terminou. A revisão foi marcada como expirada; o registo original foi preservado."},{status:410});
 return NextResponse.json({revision_id:data});
}
