import { NextResponse,type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { getOperationsContext } from "@/lib/operations/context";
export const dynamic="force-dynamic";
const bucket="rentflow-vehicle-documents";
const allowed=new Set(["application/pdf","image/jpeg","image/png"]);
export async function GET(request:NextRequest) {
 const ctx=await getOperationsContext();if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 const vehicleId=request.nextUrl.searchParams.get("vehicle_id");if(!vehicleId)return NextResponse.json({error:"Indique a viatura."},{status:400});
 const {data,error}=await ctx.supabase.from("vehicle_documents").select("id,vehicle_id,document_type,original_filename,mime_type,byte_size,issued_at,expires_at,notes,created_at,storage_path").eq("business_id",ctx.business!.id).eq("vehicle_id",vehicleId).order("created_at",{ascending:false});
 if(error)return NextResponse.json({error:"Não foi possível carregar os documentos."},{status:500});
 const docs=await Promise.all((data??[]).map(async d=>{const {data:signed}=await ctx.supabase.storage.from(bucket).createSignedUrl(d.storage_path,90);return {...d,download_url:signed?.signedUrl??null};}));
 return NextResponse.json({documents:docs});
}
export async function POST(request:NextRequest) {
 const ctx=await getOperationsContext();if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 const form=await request.formData().catch(()=>null);if(!form)return NextResponse.json({error:"Formulário inválido."},{status:400});
 const file=form.get("file"),vehicleId=String(form.get("vehicle_id")??""),type=String(form.get("document_type")??"other");
 if(!(file instanceof File)||!file.size||file.size>10485760||!allowed.has(file.type))return NextResponse.json({error:"Anexe PDF, JPG ou PNG até 10 MB."},{status:422});
 if(!["registration","insurance","inspection","ownership","authorisation","other"].includes(type))return NextResponse.json({error:"Tipo documental inválido."},{status:422});
 const {data:vehicle}=await ctx.supabase.from("vehicles").select("id").eq("business_id",ctx.business!.id).eq("id",vehicleId).maybeSingle();
 if(!vehicle)return NextResponse.json({error:"Viatura não encontrada neste negócio."},{status:404});
 const safeName=file.name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g,"_").slice(0,120)||"document";
 const path=`${ctx.business!.id}/${vehicleId}/${randomUUID()}-${safeName}`;
 const {error:uploadError}=await ctx.supabase.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false});
 if(uploadError)return NextResponse.json({error:"Não foi possível guardar o ficheiro. Confirme se a migration M2 foi aplicada."},{status:503});
 const issued=String(form.get("issued_at")??"")||null,expires=String(form.get("expires_at")??"")||null;
 const {data,error}=await ctx.supabase.from("vehicle_documents").insert({business_id:ctx.business!.id,vehicle_id:vehicleId,document_type:type,original_filename:file.name.slice(0,255),storage_path:path,mime_type:file.type,byte_size:file.size,issued_at:issued,expires_at:expires,notes:String(form.get("notes")??"").slice(0,1000)||null,created_by:ctx.user!.id}).select("id,document_type,original_filename,mime_type,byte_size,issued_at,expires_at,created_at").single();
 if(error){await ctx.supabase.storage.from(bucket).remove([path]);return NextResponse.json({error:"Não foi possível registar os metadados do documento."},{status:400});}
 return NextResponse.json({document:data},{status:201});
}
export async function DELETE(request:NextRequest) {
 const ctx=await getOperationsContext();if(ctx.response)return NextResponse.json({error:ctx.response.error},{status:ctx.response.status});
 if(!["owner","admin"].includes(ctx.business!.role))return NextResponse.json({error:"Apenas proprietários e administradores podem remover documentos."},{status:403});
 const id=request.nextUrl.searchParams.get("id");if(!id)return NextResponse.json({error:"Indique o documento."},{status:400});
 const {data:doc,error}=await ctx.supabase.from("vehicle_documents").select("id,storage_path").eq("business_id",ctx.business!.id).eq("id",id).maybeSingle();
 if(error||!doc)return NextResponse.json({error:"Documento não encontrado."},{status:404});
 const {error:removeError}=await ctx.supabase.storage.from(bucket).remove([doc.storage_path]);
 if(removeError)return NextResponse.json({error:"Não foi possível remover o ficheiro."},{status:400});
 const {error:deleteError}=await ctx.supabase.from("vehicle_documents").delete().eq("business_id",ctx.business!.id).eq("id",id);
 if(deleteError)return NextResponse.json({error:"Ficheiro removido, mas os metadados não foram apagados."},{status:500});
 return NextResponse.json({success:true});
}
