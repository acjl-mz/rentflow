import { NextResponse } from "next/server";
import { createPrivateClient } from "@/lib/supabase/private";
import { createHash, randomUUID } from "node:crypto";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store, private" };
const MAX_BYTES = 8 * 1024 * 1024;
const allowed = new Map([["application/pdf","pdf"],["image/jpeg","jpg"],["image/png","png"]]);
export async function GET(_request: Request,{params}:{params:Promise<{token:string}>}) {
 const {token}=await params;
 if(!/^[A-Za-z0-9_-]{40,64}$/.test(token))return NextResponse.json({error:"Ligação inválida ou expirada."},{status:404,headers});
 try{
  const s=createPrivateClient();const {data,error}=await s.rpc("get_rental_customer_payments",{p_token:token});
  if(error||!data)return NextResponse.json({error:"Ligação inválida ou expirada."},{status:404,headers});
  const { business_id, contract_id: _contractId, ...customerData } = data as Record<string, unknown>;
  if (typeof business_id !== "string") return NextResponse.json({error:"Ligação inválida ou expirada."},{status:404,headers});
  // Bearer-link context is resolved first; privileged reads are constrained to that
  // exact business and return only active payment instructions intended for its tenant.
  const [settingsResult, channelsResult, businessResult] = await Promise.all([
    s.from("rental_business_payment_settings").select("collection_mode,api_fee_payer").eq("business_id",business_id).maybeSingle(),
    s.from("rental_business_payment_channels").select("id,channel_type,label,account_name,account_number,bank_name,branch_name,instructions").eq("business_id",business_id).eq("is_active",true).order("display_order"),
    s.from("businesses").select("business_type").eq("id",business_id).maybeSingle(),
  ]);
  if (settingsResult.error || channelsResult.error || businessResult.error) return NextResponse.json({error:"Não foi possível consultar os canais de pagamento."},{status:503,headers});
  const settings = settingsResult.data as {collection_mode:string;api_fee_payer:string}|null;
  const mode = settings?.collection_mode ?? "lessor_channels";
  const businessType = (businessResult.data as {business_type:string}|null)?.business_type;
  const apiFeeRateBps = businessType === "individual_owner" ? 1000 : businessType === "rental_operator" ? 1200 : null;
  return NextResponse.json({
    ...customerData,
    lessor_payment: {
      collection_mode: mode,
      channels: mode === "lessor_channels" ? channelsResult.data ?? [] : [],
      api_fee_payer: mode === "rentflow_mpesa_api" ? settings?.api_fee_payer ?? "lessor_deducted" : null,
      api_fee_rate_bps: mode === "rentflow_mpesa_api" ? apiFeeRateBps : 0,
      api_provider: mode === "rentflow_mpesa_api" ? "M-Pesa" : null,
    },
  },{headers});
 }catch{return NextResponse.json({error:"Não foi possível consultar cobranças."},{status:503,headers});}
}
export async function POST(request:Request,{params}:{params:Promise<{token:string}>}) {
 const {token}=await params;
 if(!/^[A-Za-z0-9_-]{40,64}$/.test(token))return NextResponse.json({error:"Ligação inválida ou expirada."},{status:404,headers});
 let form:FormData;try{form=await request.formData()}catch{return NextResponse.json({error:"Comprovativo inválido."},{status:400,headers});}
 const chargeId=form.get("charge_id"),amountRaw=form.get("amount"),reference=form.get("reference"),file=form.get("file"),paymentChannelId=form.get("payment_channel_id");
 if(typeof chargeId!=="string"||typeof amountRaw!=="string"||typeof reference!=="string"||typeof paymentChannelId!=="string"||!(file instanceof File)||!/^([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.test(chargeId)||!/^([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.test(paymentChannelId))
  return NextResponse.json({error:"Indique a cobrança, valor, referência e comprovativo."},{status:422,headers});
 const amount=Number(amountRaw),extension=allowed.get(file.type);
 if(!Number.isFinite(amount)||amount<=0||reference.trim().length<3||reference.trim().length>100||!extension||file.size<1||file.size>MAX_BYTES)
  return NextResponse.json({error:"Valor, referência ou ficheiro inválido. Aceitamos PDF, JPEG ou PNG até 8 MB."},{status:422,headers});
 let cleanupUploadedProof: (() => Promise<void>) | null = null;
 try{
  const s=createPrivateClient(),paymentId=randomUUID(),fileId=randomUUID(),bytes=Buffer.from(await file.arrayBuffer());
  const signatureValid =
   (file.type==="application/pdf" && bytes.subarray(0,5).toString("ascii")==="%PDF-") ||
   (file.type==="image/jpeg" && bytes.length>=3 && bytes[0]===0xff && bytes[1]===0xd8 && bytes[2]===0xff) ||
   (file.type==="image/png" && bytes.length>=8 && bytes.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])));
  if(!signatureValid)return NextResponse.json({error:"O conteúdo do ficheiro não corresponde ao formato declarado."},{status:422,headers});
  const sha256=createHash("sha256").update(bytes).digest("hex");
  const {data:ctx,error:ctxError}=await s.rpc("get_rental_customer_payments",{p_token:token});
  if(ctxError||!ctx)return NextResponse.json({error:"Ligação inválida ou expirada."},{status:404,headers});
  const businessIdForMode=(ctx as {business_id?:string}).business_id;
  if(!businessIdForMode)return NextResponse.json({error:"Ligação inválida ou expirada."},{status:404,headers});
  const {data:paymentSettings,error:settingsError}=await s.from("rental_business_payment_settings").select("collection_mode").eq("business_id",businessIdForMode).maybeSingle();
  if(settingsError)return NextResponse.json({error:"Não foi possível validar o canal de pagamento."},{status:503,headers});
  if(paymentSettings?.collection_mode==="rentflow_mpesa_api")
    return NextResponse.json({error:"Este locador utiliza pagamento integrado M-Pesa. A submissão de comprovativos por canais próprios está desactivada para este contrato."},{status:409,headers});
  const charge=(ctx as {charges?:{id:string;currency_code:string;status:string}[]}).charges?.find(x=>x.id===chargeId);
  if(!charge||["paid","cancelled","expired"].includes(charge.status))return NextResponse.json({error:"Cobrança indisponível para pagamento."},{status:404,headers});
  const businessId=(ctx as {business_id?:string}).business_id;
  const contractId=(ctx as {contract_id?:string}).contract_id;
  if(!businessId||!contractId)return NextResponse.json({error:"Ligação inválida ou expirada."},{status:404,headers});
  const {data:selectedChannel,error:channelError}=await s.from("rental_business_payment_channels").select("id").eq("id",paymentChannelId).eq("business_id",businessId).eq("is_active",true).maybeSingle();
  if(channelError||!selectedChannel)return NextResponse.json({error:"Seleccione um canal de pagamento activo do locador."},{status:422,headers});
  const storagePath=businessId+"/contracts/"+contractId+"/payments/"+paymentId+"/"+fileId+"."+extension;
  const {error:uploadError}=await s.storage.from("rentflow-payment-proofs").upload(storagePath,bytes,{contentType:file.type,upsert:false});
  if(uploadError)return NextResponse.json({error:"Não foi possível guardar o comprovativo."},{status:422,headers});
  cleanupUploadedProof = async () => { await s.storage.from("rentflow-payment-proofs").remove([storagePath]); };
  const {data,error}=await s.rpc("register_rental_customer_payment_proof_with_channel",{
   p_token:token,p_charge_id:chargeId,p_payment_id:paymentId,p_amount:amount,p_reference:reference.trim(),
   p_storage_path:storagePath,p_media_type:file.type,p_size:file.size,p_sha256:sha256,p_payment_channel_id:paymentChannelId
  });
  if(error||!data){await cleanupUploadedProof();cleanupUploadedProof=null;return NextResponse.json({error:error?.message??"Não foi possível registar o comprovativo."},{status:422,headers});}
  cleanupUploadedProof=null;
  return NextResponse.json({payment_id:data,message:"Comprovativo submetido. O pagamento fica pendente de validação pelo locador."},{status:201,headers});
 }catch{
  if(cleanupUploadedProof){try{await cleanupUploadedProof();}catch{/* Preserve the original service error; orphan cleanup can be retried operationally. */}}
  return NextResponse.json({error:"Serviço de pagamentos temporariamente indisponível."},{status:503,headers});
 }
}
