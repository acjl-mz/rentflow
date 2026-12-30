import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { TeamManager } from "@/components/workspace/team-manager";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const business = await getActiveBusiness();
  if (!business) redirect("/app");
  if (business.role !== "owner" && business.role !== "admin") redirect("/app");
  return <main className="workspace-home">
    <div className="workspace-intro">
      <span className="auth-eyebrow">RENTFLOW BUSINESS · ACESSOS</span>
      <h1>Equipa e permissões</h1>
      <p>Gestão de membros do negócio {business.name}.</p>
    </div>
    <TeamManager />
  </main>;
}
