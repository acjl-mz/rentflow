import { createClient } from "@/lib/supabase/server";
import { BusinessWorkspace } from "@/components/workspace/business-workspace";
import { redirect } from "next/navigation";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function Workspace(){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const [{data:p},{data:isAdmin}]=await Promise.all([s.from("profiles").select("full_name").eq("id",user.id).maybeSingle(),s.rpc("is_global_admin")]);
 return <><BusinessWorkspace greeting={p?.full_name||user.email||"Utilizador"}/>{isAdmin===true&&<main className="workspace-home"><section className="workspace-card"><span className="workspace-card-kicker">ADMINISTRAÇÃO GLOBAL</span><h2>Super administrador</h2><p>Acesso global validado no servidor.</p><Link href="/app/admin">Abrir centro de administração →</Link></section></main>}</>;
}