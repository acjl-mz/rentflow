import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {getActiveBusiness} from "@/lib/auth/business-context";
import {getBusinessPermissions} from "@/lib/core/business-permissions";
import {ProfitabilityReport} from "@/components/workspace/profitability-report";
export const dynamic="force-dynamic";
export default async function ReportsPage(){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const business=await getActiveBusiness();if(!business)redirect("/app");
 if(!getBusinessPermissions(business.role).canViewFinancials)redirect("/app");
 return <ProfitabilityReport/>;
}
