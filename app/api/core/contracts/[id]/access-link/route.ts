import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { isUuid } from "@/lib/core/request-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  const business = await getActiveBusiness();
  if (!business) return NextResponse.json({ error: "Seleccione um negócio activo." }, { status: 409 });
  if (!getBusinessPermissions(business.role).canManageReservations) return NextResponse.json({ error: "Sem permissão para partilhar contratos." }, { status: 403 });
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: "Contrato inválido." }, { status: 422 });
  const { data: contract } = await supabase.from("rental_contracts").select("id,status").eq("id", id).eq("business_id", business.id).maybeSingle();
  if (!contract || contract.status !== "issued") return NextResponse.json({ error: "Contrato emitido não encontrado." }, { status: 404 });
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error: createError } = await supabase.rpc("create_rental_customer_access_link", {
    p_contract_id: id, p_token_hash: tokenHash, p_expires_at: expiresAt,
  });
  if (createError || !data) return NextResponse.json({ error: "Não foi possível criar o acesso do locatário." }, { status: 422 });
  const origin = new URL(_request.url).origin;
  return NextResponse.json({ url: origin + "/rental/" + token, expires_at: expiresAt }, { status: 201 });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const business=await getActiveBusiness();if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 if(!getBusinessPermissions(business.role).canManageReservations)return NextResponse.json({error:"Sem permissão para revogar ligações."},{status:403});
 const {id}=await params;if(!isUuid(id))return NextResponse.json({error:"Contrato inválido."},{status:422});
 const {data,error:revokeError}=await supabase.rpc("revoke_rental_customer_access_links",{p_contract_id:id});
 if(revokeError||data===null)return NextResponse.json({error:"Não foi possível revogar as ligações."},{status:422});
 return NextResponse.json({revoked:data});
}
