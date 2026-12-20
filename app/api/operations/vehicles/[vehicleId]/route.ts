import { NextResponse,type NextRequest } from "next/server";
import { getOperationsContext } from "@/lib/operations/context";
export const dynamic="force-dynamic";
export async function PATCH(request:NextRequest,{params}:{params:Promise<{vehicleId:string}>}) {
 const ctx=await getOperationsContext(); if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 const {vehicleId}=await params;
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const v=body as Record<string,unknown>; const update: {registration_number?:string;make?:string;model?:string;model_year?:number|null;daily_rate?:number;status?:string;notes?:string|null}={};
 if(typeof v.registration_number==="string")update.registration_number=v.registration_number.trim().toUpperCase();
 if(typeof v.make==="string")update.make=v.make.trim();
 if(typeof v.model==="string")update.model=v.model.trim();
 if(v.model_year===null||typeof v.model_year==="number")update.model_year=v.model_year;
 if(typeof v.daily_rate==="number"&&Number.isFinite(v.daily_rate)&&v.daily_rate>=0)update.daily_rate=v.daily_rate;
 if(typeof v.status==="string"&&["available","reserved","rented","maintenance","inactive"].includes(v.status))update.status=v.status;
 if(typeof v.notes==="string"||v.notes===null)update.notes=v.notes;
 if(!Object.keys(update).length)return NextResponse.json({error:"Nenhuma alteração válida."},{status:422});
 const {data,error}=await ctx.supabase.from("vehicles").update(update).eq("business_id",ctx.business!.id).eq("id",vehicleId).select("id,registration_number,make,model,model_year,status,daily_rate,currency_code,notes,updated_at").maybeSingle();
 if(error)return NextResponse.json({error:error.code==="23505"?"Matrícula já registada neste negócio.":"Não foi possível actualizar a viatura."},{status:error.code==="23505"?409:400});
 if(!data)return NextResponse.json({error:"Viatura não encontrada."},{status:404});
 return NextResponse.json({vehicle:data});
}
