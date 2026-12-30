import { NextResponse, type NextRequest } from "next/server";
import { createApiContext } from "@/lib/auth/api-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { validateExpenseMutation } from "@/lib/core/expense-validation";
export const dynamic = "force-dynamic";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type Params={params:Promise<{expenseId:string}>};
export async function PUT(request:NextRequest,{params}:Params){
 const {expenseId}=await params;
 if(!uuid.test(expenseId))return NextResponse.json({error:"Identificador inválido."},{status:422});
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageExpenses)return NextResponse.json({error:"Sem permissão para actualizar despesas."},{status:403});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Pedido inválido."},{status:400});}
 const parsed=validateExpenseMutation(body,true);
 if(!parsed.ok)return NextResponse.json({error:parsed.error},{status:422});
 const {data,error}=await supabase.rpc("update_business_expense" as never,{p_business_id:business.id,p_expense_id:expenseId,p_vehicle_id:parsed.value.vehicle_id,p_category:parsed.value.category,p_description:parsed.value.description,p_amount:parsed.value.amount,p_expense_date:parsed.value.expense_date,p_reference:parsed.value.reference} as never);
 if(error)return NextResponse.json({error:error.code==="42501"?"Sem permissão para actualizar despesas.":error.code==="P0002"?"Despesa não encontrada.":error.code==="23503"?"Viatura não pertence ao negócio activo.":"Não foi possível actualizar a despesa."},{status:error.code==="42501"?403:error.code==="P0002"?404:400});
 return NextResponse.json({updated:true,expense_id:data});
}
export async function DELETE(request:NextRequest,{params}:Params){
 const {expenseId}=await params;
 if(!uuid.test(expenseId))return NextResponse.json({error:"Identificador inválido."},{status:422});
 const context=await createApiContext(request);
 if(!context.ok)return NextResponse.json({error:context.error},{status:context.status});
 const {supabase,business}=context;
 if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageExpenses)return NextResponse.json({error:"Sem permissão para remover despesas."},{status:403});
 const {data,error}=await supabase.rpc("delete_business_expense" as never,{p_business_id:business.id,p_expense_id:expenseId} as never);
 if(error)return NextResponse.json({error:error.code==="42501"?"Sem permissão para remover despesas.":error.code==="P0002"?"Despesa não encontrada.":"Não foi possível remover a despesa."},{status:error.code==="42501"?403:error.code==="P0002"?404:400});
 return NextResponse.json({deleted:Boolean(data),expense_id:expenseId});
}
