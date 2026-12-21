import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { ContractManager } from "@/components/workspace/contract-manager";
import { ContractTemplateManager } from "@/components/workspace/contract-template-manager";
import { ContractOperationsManager } from "@/components/workspace/contract-operations-manager";

export const dynamic = "force-dynamic";

export default async function ContractsPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const business = await getActiveBusiness();
  if (!business) redirect("/app");
  return <main className="workspace-home">
    <div className="workspace-intro">
      <span className="auth-eyebrow">RENTFLOW BUSINESS · M3</span>
      <h1>Contratos de aluguer</h1>
      <p>Crie rascunhos a partir de reservas e emita versões documentais com histórico imutável para {business.name}.</p>
    </div>
    <ContractManager />
    <ContractTemplateManager />
    <ContractOperationsManager />
  </main>;
}
