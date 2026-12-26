import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PlatformGovernanceManager } from "@/components/workspace/platform-governance-manager";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: isAdmin, error } = await supabase.rpc("is_global_admin");
  if (error || isAdmin !== true) redirect("/app");

  return (
    <main className="workspace-home">
      <div className="workspace-intro">
        <span className="auth-eyebrow">RENTFLOW · ADMINISTRAÇÃO GLOBAL</span>
        <h1>Centro de administração</h1>
        <p>Área reservada a utilizadores com autoridade global atribuída no servidor.</p>
      </div>
      <section className="workspace-grid">
        <article className="workspace-card workspace-primary">
          <span className="workspace-card-kicker">IDENTIDADE GLOBAL</span>
          <h2>Super administrador activo</h2>
          <p>A autorização é validada pela função segura do RentFlow Core. Não depende de metadata editável pelo utilizador nem de memberships empresariais.</p>
          <small>Conta autenticada: {user.email}</small>
        </article>
        <article className="workspace-card">
          <span className="workspace-card-kicker">GOVERNAÇÃO</span>
          <h2>Governação comercial e documental</h2>
          <p>Gestão centralizada da comissão da plataforma e da biblioteca oficial de contratos, com registo de auditoria e controlo global.</p>
        </article>
      </section>
      <PlatformGovernanceManager />
    </main>
  );
}
