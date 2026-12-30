import { NextResponse } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const c=await createApiContext(request);if(!c.ok)return NextResponse.json({error:c.error},{status:c.status});
 if(!c.business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(c.business.role).canManagePayments)return NextResponse.json({error:"Sem permissão."},{status:403});
 const [settings,channels,platform,businessProfile]=await Promise.all([
  c.supabase.from("rental_business_payment_settings").select("business_id,collection_mode,api_fee_payer,updated_at").eq("business_id",c.business.id).maybeSingle(),
  c.supabase.from("rental_business_payment_channels").select("id,channel_type,label,account_name,account_number,bank_name,branch_name,instructions,is_active,display_order").eq("business_id",c.business.id).order("display_order"),
  c.supabase.from("rental_platform_payment_channels").select("id,channel_type,label,account_name,account_number,bank_name,branch_name,instructions,is_active,display_order").eq("is_active",true).order("display_order"),
  c.supabase.from("businesses").select("business_type").eq("id",c.business.id).maybeSingle()
 ]);
 if(settings.error||channels.error||platform.error||businessProfile.error)return NextResponse.json({error:"Falha ao consultar configurações de pagamento."},{status:500});
 return NextResponse.json({settings:settings.data??{collection_mode:"lessor_channels",api_fee_payer:"lessor_deducted"},business_type:businessProfile.data?.business_type??null,api_fee_rate_bps:businessProfile.data?.business_type==="individual_owner"?1000:businessProfile.data?.business_type==="rental_operator"?1200:null,lessor_channels:channels.data??[],platform_channels:platform.data??[]},{headers:{"Cache-Control":"private,no-store"}});
}
export async function PUT(request:Request){
 const c=await createApiContext(request);if(!c.ok)return NextResponse.json({error:c.error},{status:c.status});
 if(!c.business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!["owner","admin"].includes(c.business.role))return NextResponse.json({error:"Apenas o proprietário ou administrador pode alterar estas definições."},{status:403});
 let b:unknown;try{b=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!b||typeof b!=="object"||Array.isArray(b))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=b as Record<string,unknown>;
 if(Object.keys(v).some(k=>!["collection_mode","api_fee_payer"].includes(k))||
 !["rentflow_mpesa_api","lessor_channels"].includes(String(v.collection_mode))||
 !["lessor_deducted","tenant_added"].includes(String(v.api_fee_payer)))
 return NextResponse.json({error:"Configuração inválida."},{status:422});
 const {data,error}=await c.supabase.from("rental_business_payment_settings").upsert({business_id:c.business.id,collection_mode:v.collection_mode as string,api_fee_payer:v.api_fee_payer as string,updated_by:c.user.id,updated_at:new Date().toISOString()}).select("business_id,collection_mode,api_fee_payer,updated_at").single();
 if(error||!data)return NextResponse.json({error:"Não foi possível guardar as definições."},{status:422});
 return NextResponse.json({settings:data},{headers:{"Cache-Control":"private,no-store"}});
}
