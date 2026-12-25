import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
 const context=await createApiContext(request);if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 if(!context.business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(context.business.role).canManagePayments)return NextResponse.json({error:"Sem permissão para consultar regras financeiras."},{status:403});
 const {data,error}=await context.supabase.from("rental_distribution_rules").select("*").eq("business_id",context.business.id).order("valid_from",{ascending:false});
 if(error)return NextResponse.json({error:"Não foi possível consultar regras."},{status:500});
 return NextResponse.json({rules:data??[]},{headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(request:NextRequest) {
 const context=await createApiContext(request);if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const b=context.business;if(!b)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(b.role).canManagePayments)return NextResponse.json({error:"Sem permissão para gerir regras financeiras."},{status:403});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>;
 if(Object.keys(v).some(k=>!["lessor_share_bps","platform_share_bps","valid_from","valid_until"].includes(k))||
   !Number.isInteger(v.lessor_share_bps)||!Number.isInteger(v.platform_share_bps)||
   (v.lessor_share_bps as number)<0||(v.platform_share_bps as number)<0||
   (v.lessor_share_bps as number)+(v.platform_share_bps as number)!==10000||
   typeof v.valid_from!=="string"||Number.isNaN(Date.parse(v.valid_from))||
   (v.valid_until!==null&&v.valid_until!==undefined&&(typeof v.valid_until!=="string"||Number.isNaN(Date.parse(v.valid_until)))))
  return NextResponse.json({error:"A distribuição deve totalizar 100% e ter um período válido."},{status:422});
 const {data,error}=await context.supabase.rpc("create_rental_distribution_rule",{
  p_business_id:b.id,p_currency_code:b.currency_code??"MZN",p_lessor_share_bps:v.lessor_share_bps as number,
  p_platform_share_bps:v.platform_share_bps as number,p_valid_from:v.valid_from as string,p_valid_until:(v.valid_until as string|null|undefined)??null
 });
 if(error||!data)return NextResponse.json({error:error?.message??"Não foi possível guardar a regra."},{status:error?.code==="42501"?403:422});
 return NextResponse.json({rule_id:data},{status:201});
}
