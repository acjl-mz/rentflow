import { NextResponse, type NextRequest } from "next/server";
import { getOperationsContext } from "@/lib/operations/context";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getOperationsContext();
  if (ctx.response) return NextResponse.json({ error: ctx.response.error }, { status: ctx.response.status });
  const { data, error } = await ctx.supabase.from("vehicles").select("id,registration_number,make,model,model_year,status,daily_rate,currency_code,created_at").eq("business_id",ctx.business!.id).is("archived_at",null).order("created_at",{ascending:false});
  if (error) return NextResponse.json({ error:"Não foi possível carregar a frota." },{status:500});
  return NextResponse.json({ vehicles:data ?? [] });
}

export async function POST(request: NextRequest) {
  const ctx = await getOperationsContext();
  if (ctx.response) return NextResponse.json({ error:ctx.response.error },{status:ctx.response.status});
  let body: unknown;
  try { body=await request.json(); } catch { return NextResponse.json({error:"Pedido inválido."},{status:400}); }
  if (!body || typeof body!=="object" || Array.isArray(body)) return NextResponse.json({error:"Dados inválidos."},{status:422});
  const v=body as Record<string,unknown>;
  const registration=typeof v.registration_number==="string"?v.registration_number.trim().toUpperCase():"";
  const make=typeof v.make==="string"?v.make.trim():"";
  const model=typeof v.model==="string"?v.model.trim():"";
  const year=v.model_year==null?null:Number(v.model_year);
  const rate=v.daily_rate==null?0:Number(v.daily_rate);
  if(registration.length<2||registration.length>32||!make||make.length>80||!model||model.length>100|| (year!==null&&(!Number.isInteger(year)||year<1950||year>2100))||!Number.isFinite(rate)||rate<0) return NextResponse.json({error:"Verifique matrícula, marca, modelo, ano e tarifa."},{status:422});
  const {data,error}=await ctx.supabase.from("vehicles").insert({business_id:ctx.business!.id,created_by:ctx.user!.id,registration_number:registration,make,model,model_year:year,daily_rate:rate,currency_code:"MZN"}).select("id,registration_number,make,model,model_year,status,daily_rate,currency_code").single();
  if(error) return NextResponse.json({error:error.code==="23505"?"Já existe uma viatura com essa matrícula.":"Não foi possível registar a viatura."},{status:error.code==="23505"?409:400});
  return NextResponse.json({vehicle:data},{status:201});
}
