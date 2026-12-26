import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";

export const dynamic = "force-dynamic";
const categories = ["fuel","maintenance","insurance","licensing","cleaning","tolls","parking","staff","other"] as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canViewFinancials)return NextResponse.json({error:"Sem permissão para consultar despesas."},{status:403});
 const url=new URL(request.url),from=url.searchParams.get("from"),to=url.searchParams.get("to");
 let query=supabase.from("business_expenses").select("id,vehicle_id,category,description,amount,currency_code,expense_date,reference,created_at,vehicles(registration_number,make,model)").eq("business_id",business.id).order("expense_date",{ascending:false}).limit(500);
 if(from&&/^\d{4}-\d{2}-\d{2}$/.test(from))query=query.gte("expense_date",from);
 if(to&&/^\d{4}-\d{2}-\d{2}$/.test(to))query=query.lte("expense_date",to);
 const {data,error}=await query;
 if(error)return NextResponse.json({error:"Não foi possível consultar as despesas."},{status:500});
 const expenses=data??[];
 const total=expenses.reduce((sum,row)=>sum+Number(row.amount),0);
 const byCategory=categories.map(category=>({category,total:expenses.filter(row=>row.category===category).reduce((sum,row)=>sum+Number(row.amount),0)})).filter(row=>row.total>0);
 return NextResponse.json({expenses,summary:{count:expenses.length,total,currency_code:business.currency_code,by_category:byCategory},permissions:getBusinessPermissions(business.role)});
}

export async function POST(request: NextRequest) {
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageExpenses)return NextResponse.json({error:"Sem permissão para registar despesas."},{status:403});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Dados inválidos."},{status:422});
 const value=body as Record<string,unknown>;
 if(Object.keys(value).some(key=>!["vehicle_id","category","description","amount","expense_date","reference"].includes(key))||
 (value.vehicle_id!==null&&value.vehicle_id!==undefined&&(typeof value.vehicle_id!=="string"||!uuid.test(value.vehicle_id)))||
 typeof value.category!=="string"||!categories.includes(value.category as typeof categories[number])||
 typeof value.description!=="string"||value.description.trim().length<3||value.description.length>500||
 typeof value.amount!=="number"||!Number.isFinite(value.amount)||value.amount<=0||
 typeof value.expense_date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value.expense_date)||
 (value.reference!==undefined&&value.reference!==null&&(typeof value.reference!=="string"||value.reference.length>120)))
 return NextResponse.json({error:"Dados da despesa inválidos."},{status:422});
 const {data,error}=await supabase.rpc("create_business_expense" as never,{p_business_id:business.id,p_vehicle_id:(value.vehicle_id as string|null)??null,p_category:value.category,p_description:value.description.trim(),p_amount:value.amount,p_expense_date:value.expense_date,p_reference:(value.reference as string|null)??null} as never);
 if(error)return NextResponse.json({error:error.code==="42501"?"Sem permissão para registar despesas.":"Não foi possível registar a despesa."},{status:error.code==="42501"?403:400});
 return NextResponse.json({expense_id:data},{status:201});
}
