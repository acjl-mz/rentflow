import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { CustomerManager } from "@/components/workspace/customer-manager";
export const dynamic = "force-dynamic";
export default async function CustomersPage() {
 const s=await createClient(); const {data:{user},error}=await s.auth.getUser(); if(error||!user) redirect("/login");
 const business=await getActiveBusiness(); if(!business) redirect("/app");
 return <main className="workspace-home"><div className="workspace-intro"><span className="auth-eyebrow">RENTFLOW BUSINESS · RELACIONAMENTO</span><h1>Clientes</h1><p>Registo e consulta dos clientes de {business.name}.</p></div><CustomerManager /></main>;
}