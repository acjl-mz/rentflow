import { NextResponse, type NextRequest } from "next/server";
import { getOperationsContext } from "@/lib/operations/context";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx=await getOperationsContext();
  if(ctx.response) return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
  const {data,error}=await ctx.supabase.from("customers").select("id,full_name,phone,email,status,created_at").eq("business_id",ctx.business!.id).is("archived_at",null).order("created_at",{ascending:false});
  if(error) return NextResponse.json({error:"Não foi possível carregar os clientes."},{status:500});
  return NextResponse.json({customers:data??[]});
}

export async function POST(request:NextRequest) {
  const ctx=await getOperationsContext();
  if(ctx.response) return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
  let body:unknown; try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
  if(!body||typeof body!=="object"||Array.isArray(body)) return NextResponse.json({error:"Dados inválidos."},{status:422});
  const v=body as Record<string,unknown>;
  const fullName=typeof v.full_name==="string"?v.full_name.trim():"";
  const phone=typeof v.phone==="string"?v.phone.trim():null;
  const email=typeof v.email==="string"?v.email.trim().toLowerCase():null;
  if(fullName.length<2||fullName.length>160||(phone&&phone.length>40)||(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254))) return NextResponse.json({error:"Verifique o nome, telefone e email."},{status:422});
  const {data,error}=await ctx.supabase.from("customers").insert({business_id:ctx.business!.id,created_by:ctx.user!.id,full_name:fullName,phone:phone||null,email:email||null}).select("id,full_name,phone,email,status,created_at").single();
  if(error) return NextResponse.json({error:"Não foi possível registar o cliente."},{status:400});
  return NextResponse.json({customer:data},{status:201});
}
