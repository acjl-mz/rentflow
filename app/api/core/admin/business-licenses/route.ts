import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validDate=(value:unknown)=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&new Date(value+"T00:00:00.000Z").toISOString().slice(0,10)===value;
async function adminContext(){
 const supabase=await createClient();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)return {response:NextResponse.json({error:"Autenticação necessária."},{status:401})};
 const {data,error:adminError}=await supabase.rpc("is_global_admin");
 if(adminError||data!==true)return {response:NextResponse.json({error:"Apenas o Super Admin RentFlow pode gerir licenças."},{status:403})};
 return {supabase};
}
export async function GET(){
 const context=await adminContext();if("response" in context)return context.response;
 const {data,error}=await context.supabase.rpc("list_business_licenses");
 if(error)return NextResponse.json({error:"Não foi possível consultar licenças."},{status:500});
 return NextResponse.json({licenses:data??[]},{headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(request:NextRequest){
 const context=await adminContext();if("response" in context)return context.response;
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const value=body as Record<string,unknown>;
 if(Object.keys(value).some(key=>!["business_id","plan_code","status","valid_from","valid_until","internal_notes"].includes(key))||
  typeof value.business_id!=="string"||!uuid.test(value.business_id)||
  !["individual","professional","business"].includes(String(value.plan_code))||
  !["active","suspended"].includes(String(value.status))||!validDate(value.valid_from)||
  (value.valid_until!==null&&value.valid_until!==undefined&&!validDate(value.valid_until))||
  (typeof value.valid_until==="string"&&value.valid_until<String(value.valid_from))||
  (value.internal_notes!==null&&value.internal_notes!==undefined&&(typeof value.internal_notes!=="string"||value.internal_notes.length>2000)))
  return NextResponse.json({error:"Dados de licença inválidos."},{status:422});
 const {data,error}=await context.supabase.rpc("assign_business_license",{
  p_business_id:value.business_id,p_plan_code:value.plan_code,p_status:value.status,p_valid_from:value.valid_from,
  p_valid_until:value.valid_until??null,p_internal_notes:value.internal_notes??null
 });
 if(error||!data)return NextResponse.json({error:error?.code==="42501"?"Sem permissão para gerir licenças.":"Não foi possível guardar a licença."},{status:error?.code==="42501"?403:422});
 return NextResponse.json({license_id:data},{status:201});
}
