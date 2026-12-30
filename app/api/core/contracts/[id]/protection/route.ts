import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";
export const dynamic="force-dynamic";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 const {id}=await params;
 if(!isUuid(id))return NextResponse.json({error:"Contrato inválido."},{status:422});
 const {data,error}=await supabase.from("rental_contract_protection")
  .select("id,contract_id,required,amount,currency_code,terms,customer_acknowledged_at,disposition,disposition_amount,disposition_note,updated_at")
  .eq("contract_id",id).eq("business_id",business.id).maybeSingle();
 if(error)return NextResponse.json({error:"Não foi possível consultar a garantia."},{status:500});
 return NextResponse.json({protection:data??null},{headers:{"Cache-Control":"private, no-store"}});
}

export async function PUT(request:NextRequest,{params}:{params:Promise<{id:string}>}){const context=await createApiContext(request);if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});const {supabase,business}=context;if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});if(!getBusinessPermissions(business.role).canManageReservations)return NextResponse.json({error:"Sem permissão para configurar a protecção."},{status:403});const {id}=await params;if(!isUuid(id))return NextResponse.json({error:"Contrato inválido."},{status:422});let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});const v=body as Record<string,unknown>;if(Object.keys(v).some(k=>!["required","amount","terms"].includes(k))||typeof v.required!=="boolean"||(v.amount!==null&&v.amount!==undefined&&(typeof v.amount!=="number"||!Number.isFinite(v.amount)||v.amount<0))||(v.terms!==undefined&&v.terms!==null&&(typeof v.terms!=="string"||v.terms.length>5000)))return NextResponse.json({error:"Condições de garantia inválidas."},{status:422});const {data,error:saveError}=await supabase.rpc("save_rental_contract_protection",{p_contract_id:id,p_required:v.required,p_amount:v.amount??null,p_terms:v.terms??null});if(saveError||!data)return NextResponse.json({error:"Não foi possível guardar a configuração."},{status:422});return NextResponse.json({protection_id:data},{headers:{"Cache-Control":"private, no-store"}});}
