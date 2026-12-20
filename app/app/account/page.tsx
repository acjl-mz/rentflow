import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfileSettings } from "@/components/account/profile-settings";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="workspace-home">
      <div className="workspace-intro">
        <span className="auth-eyebrow">CONTA E IDENTIDADE</span>
        <h1>O seu perfil.</h1>
        <p>Gerir os dados pessoais associados à sua conta RentFlow.</p>
      </div>
      <ProfileSettings
        email={user.email ?? ""}
        initialName={profile?.full_name ?? ""}
        initialPhone={profile?.phone ?? ""}
      />
    </main>
  );
}
