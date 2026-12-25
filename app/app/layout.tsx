import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getBusinessPermissions } from "@/lib/core/business-permissions";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const [{ data: profile }, activeBusiness, { data: isAdmin }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    getActiveBusiness(),
    supabase.rpc("is_global_admin"),
  ]);
  const permissions = activeBusiness ? getBusinessPermissions(activeBusiness.role) : null;
  return <div className="app-shell"><header className="app-header">
    <Link href="/app" className="auth-brand"><span className="auth-mark">R</span>rentflow<span>.</span></Link>
    <nav className="app-primary-nav" aria-label="Navegação principal"><Link href="/app">Workspace</Link>{activeBusiness && <>{permissions?.canManageFleet && <Link href="/app/fleet">Frota</Link>}{permissions?.canManageCustomers && <Link href="/app/customers">Clientes</Link>}{permissions?.canManageReservations && <Link href="/app/reservations">Reservas</Link>}{permissions?.canManageContracts && <Link href="/app/contracts">Contratos</Link>}{permissions?.canManagePayments && <><Link href="/app/payments">Cobranças</Link><Link href="/app/accounting">Contabilidade</Link></>}</>}{isAdmin && <Link href="/app/admin">Administração</Link>}<Link href="/app/account">Perfil</Link></nav>
    <div className="app-user">{activeBusiness && <span className="app-active-business">{activeBusiness.name}</span>}<span>{profile?.full_name || user.email}</span><form action="/auth/signout" method="post"><button>Sair</button></form></div>
  </header>{children}</div>;
}
