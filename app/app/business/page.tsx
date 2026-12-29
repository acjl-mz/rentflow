import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { BusinessSettings } from "@/components/workspace/business-settings";

export const dynamic = "force-dynamic";

export default async function BusinessPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const business = await getActiveBusiness();
  if (!business) redirect("/app");
  return <main className="workspace-home">
    <div className="workspace-intro">
      <span className="auth-eyebrow">RENTFLOW BUSINESS · CONFIGURAÇÕES</span>
      <h1>Perfil empresarial</h1>
      <p>Identidade e parâmetros operacionais de {business.name}.</p>
    </div>
    <BusinessSettings />
  </main>;
}
