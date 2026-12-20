import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AuthForm } from "@/components/auth/auth-form";

export const dynamic = "force-dynamic";

export default async function Signup() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) redirect("/login?reason=session");
  if (user) redirect("/app");
  return <Suspense><AuthForm mode="signup" /></Suspense>;
}
