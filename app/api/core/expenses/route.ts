import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { parseExpenseFilters, validateExpenseMutation } from "@/lib/core/expense-validation";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canViewFinancials)return NextResponse.json({error:"Sem permissão para consultar despesas."},{status:403});
 const parsed=parseExpenseFilters(new URL(request.url).searchParams);
 if(!parsed.ok)return NextResponse.json({error:parsed.error},{status:422});
 const f=parsed.value;
 let query=supabase.from("business_expenses")
  .select("id,vehicle_id,category,description,amount,currency_code,expense_date,reference,created_at,vehicles(registration_number,make,model)",{count:"exact"})
  .eq("business_id",business.id).order("expense_date",{ascending:false}).order("created_at",{ascending:false})
  .range(f.offset,f.offset+f.limit-1);
 if(f.from)query=query.gte("expense_date",f.from);
 if(f.to)query=query.lte("expense_date",f.to);
 if(f.category)query=query.eq("category",f.category);
 if(f.vehicleId)query=query.eq("vehicle_id",f.vehicleId);
 if(f.search){const term=f.search.replace(/[,%()]/g," ");query=query.or("description.ilike.%"+term+"%,reference.ilike.%"+term+"%");}
 const {data,error,count}=await query;
 if(error)return NextResponse.json({error:"Não foi possível consultar as despesas."},{status:500});
 const expenses=data??[],total=expenses.reduce((sum,row)=>sum+Number(row.amount),0);
 const categories=[...new Set(expenses.map(row=>row.category))];
 const byCategory=categories.map(category=>({category,total:expenses.filter(row=>row.category===category).reduce((sum,row)=>sum+Number(row.amount),0)}));
 return NextResponse.json({expenses,summary:{count:count??0,page_count:expenses.length,page_total:total,currency_code:business.currency_code,by_category:byCategory},pagination:{limit:f.limit,offset:f.offset,total:count??0,has_more:(count??0)>f.offset+expenses.length}});
}
export async function POST(request: NextRequest) {
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageExpenses)return NextResponse.json({error:"Sem permissão para registar despesas."},{status:403});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
 const parsed=validateExpenseMutation(body);
 if(!parsed.ok)return NextResponse.json({error:parsed.error},{status:422});
 const {data,error}=await supabase.rpc("create_business_expense" as never,{p_business_id:business.id,p_vehicle_id:parsed.value.vehicle_id,p_category:parsed.value.category,p_description:parsed.value.description,p_amount:parsed.value.amount,p_expense_date:parsed.value.expense_date,p_reference:parsed.value.reference} as never);
 if(error)return NextResponse.json({error:error.code==="42501"?"Sem permissão para registar despesas.":error.code==="23503"?"Viatura não pertence ao negócio activo.":"Não foi possível registar a despesa."},{status:error.code==="42501"?403:400});
 return NextResponse.json({expense_id:data},{status:201});
}
