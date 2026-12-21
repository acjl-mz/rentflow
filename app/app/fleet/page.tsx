import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { VehicleManager } from "@/components/workspace/vehicle-manager";
export const dynamic = "force-dynamic";
export default async function FleetPage() {
 const s=await createClient(); const {data:{user},error}=await s.auth.getUser(); if(error||!user) redirect("/login");
 const business=await getActiveBusiness(); if(!business) redirect("/app");
 return <main className="workspace-home"><div className="workspace-intro"><span className="auth-eyebrow">RENTFLOW BUSINESS · OPERAÇÕES</span><h1>Frota</h1><p>Gestão de viaturas de {business.name}.</p></div><VehicleManager /></main>;
}