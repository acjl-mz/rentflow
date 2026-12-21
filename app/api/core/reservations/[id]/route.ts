import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {getActiveBusiness} from "@/lib/auth/business-context";
export const dynamic="force-dynamic";
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const s=await createClient();const {data:{user},error}=await s.auth.getUser();if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const b=await getActiveBusiness();if(!b)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 const {id}=await params;let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Pedido inválido."},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==1||!["confirmed","cancelled","completed"].includes(String((body as Record<string,unknown>).status)))return NextResponse.json({error:"Transição de estado inválida."},{status:422});
 const status=(body as {status:string}).status;
 const {data,error:e}=await s.from("reservations").update({status}).eq("id",id).eq("business_id",b.id).select("id,status").maybeSingle();
 if(e)return NextResponse.json({error:"Não foi possível alterar a reserva."},{status:422});
 if(!data)return NextResponse.json({error:"Reserva não encontrada ou transição não permitida."},{status:404});
 return NextResponse.json({reservation:data});
}