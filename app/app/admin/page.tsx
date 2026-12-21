import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
          <h2>Gestão global</h2>
          <p>Os módulos de gestão global serão disponibilizados progressivamente, com auditoria e permissões específicas.</p>
        </article>
      </section>
    </main>
  );
}
