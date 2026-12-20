import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveBusiness } from "@/lib/auth/business-context";
import { OperationsWorkspace } from "@/components/operations/operations-workspace";

export const dynamic = "force-dynamic";

export default async function OperationsPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const business = await getActiveBusiness();
  if (!business) redirect("/app");
  if (!["owner", "admin", "manager", "operations"].includes(business.role)) redirect("/app");
  return <OperationsWorkspace businessName={business.name} />;
}
