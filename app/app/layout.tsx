import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { getWorkspaceNavigationItems } from "@/lib/core/workspace-navigation";
import { WorkspaceNavigation } from "@/components/workspace/workspace-navigation";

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
  const navigationItems = getWorkspaceNavigationItems(activeBusiness?.role ?? null, Boolean(isAdmin));
  return <div className="app-shell"><header className="app-header">
    <Link href="/app" className="auth-brand"><span className="auth-mark">R</span>rentflow<span>.</span></Link>
    <WorkspaceNavigation items={navigationItems} />
    <div className="app-user">{activeBusiness && <span className="app-active-business">{activeBusiness.name}</span>}<span>{profile?.full_name || user.email}</span><form action="/auth/signout" method="post"><button>Sair</button></form></div>
  </header>{children}</div>;
}
