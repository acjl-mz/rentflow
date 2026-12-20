import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BusinessWorkspace } from "@/components/workspace/business-workspace";
import { getActiveBusiness } from "@/lib/auth/business-context";
export const dynamic = "force-dynamic";
export default async function Workspace() {
 const supabase=await createClient();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user) redirect("/login");
 const [{data:profile},business]=await Promise.all([supabase.from("profiles").select("full_name").eq("id",user.id).maybeSingle(),getActiveBusiness()]);
 if(business) redirect("/app/operations");
 return <BusinessWorkspace greeting={profile?.full_name||user.email||"Utilizador"}/>;
}