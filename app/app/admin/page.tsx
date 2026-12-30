import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PlatformGovernanceManager } from "@/components/workspace/platform-governance-manager";
import { PlatformDocumentLibrary } from "@/components/workspace/platform-document-library";
import { PlatformPaymentChannelManager } from "@/components/workspace/platform-payment-channel-manager";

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
      </section>
      <section className="workspace-section">
        <PlatformDocumentLibrary />
      </section>
      <section className="workspace-section">
        <PlatformPaymentChannelManager />
      </section>
      <section className="workspace-section">
        <div className="workspace-section-heading">
          <span className="workspace-card-kicker">CONTROLO EXCLUSIVO DA PLATAFORMA</span>
          <h2>Políticas e modelos oficiais</h2>
          <p>Configuração central auditável. Os negócios não podem alterar a comissão nem publicar modelos contratuais da plataforma.</p>
        </div>
        <PlatformGovernanceManager />
      </section>
    </main>
  );
}
