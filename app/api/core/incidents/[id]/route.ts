import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
const STATUSES=["open","under_review","resolved","closed"] as const;
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageReservations)return NextResponse.json({error:"Sem permissão para actualizar ocorrências."},{status:403});
 const {id}=await params;
 if(!isUuid(id))return NextResponse.json({error:"Ocorrência inválida."},{status:422});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>;
 if(Object.keys(v).some(k=>!["status","resolution"].includes(k))||typeof v.status!=="string"||!STATUSES.includes(v.status as typeof STATUSES[number])||(v.resolution!==undefined&&v.resolution!==null&&(typeof v.resolution!=="string"||v.resolution.length>5000))||(["resolved","closed"].includes(String(v.status))&&(typeof v.resolution!=="string"||v.resolution.trim().length<5)))
  return NextResponse.json({error:"Estado ou resolução inválidos."},{status:422});
 const {data,error}=await supabase.rpc("update_rental_incident_status",{p_incident_id:id,p_status:v.status,p_resolution:v.resolution??null});
 if(error||!data)return NextResponse.json({error:"Não foi possível actualizar a ocorrência."},{status:422});
 return NextResponse.json({incident_id:data},{headers:{"Cache-Control":"private, no-store"}});
}
