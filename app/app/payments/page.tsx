import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { PaymentManager } from "@/components/workspace/payment-manager";
export const dynamic="force-dynamic";
export default async function PaymentsPage(){
 const s=await createClient();const {data:{user},error}=await s.auth.getUser();if(error||!user)redirect("/login");
 const business=await getActiveBusiness();if(!business)redirect("/app");
 return <main className="workspace-home"><div className="workspace-intro"><span className="auth-eyebrow">RENTFLOW BUSINESS · M4</span><h1>Cobranças e pagamentos</h1><p>Registe cobranças, valide comprovativos e consulte a distribuição dos recebimentos de {business.name}.</p></div><PaymentManager currency={business.currency_code??"MZN"}/></main>;
}
