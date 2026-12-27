import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";
import { AccountingManager } from "@/components/workspace/accounting-manager";
export const dynamic="force-dynamic";
export default async function AccountingPage(){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const business=await getActiveBusiness();if(!business)redirect("/app");
 if(!getBusinessPermissions(business.role).canManagePayments)redirect("/app");
 return <main className="workspace-home"><div className="workspace-intro"><span className="auth-eyebrow">RENTFLOW BUSINESS · M5</span><h1>Contabilidade e liquidações</h1><p>Ledger, beneficiários, reconciliação e histórico contabilístico de {business.name}. As operações de liquidação são exclusivamente simuladas.</p></div><AccountingManager currency={business.currency_code??"MZN"} canVerifyBeneficiaries={["owner","admin"].includes(business.role)} canManageSettlement={["owner","admin","finance"].includes(business.role)}/></main>;
}