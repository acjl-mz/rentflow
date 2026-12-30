import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {getActiveBusiness} from "@/lib/auth/business-context";
import {getBusinessPermissions} from "@/lib/core/business-permissions";
import {BusinessIntelligenceReport} from "@/components/workspace/business-intelligence-report";
import {FinancialPerformanceReport} from "@/components/workspace/financial-performance-report";
export const dynamic="force-dynamic";
export default async function BusinessIntelligencePage(){
 const supabase=await createClient();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)redirect("/login");
 const business=await getActiveBusiness();
 if(!business)redirect("/app");
 if(!getBusinessPermissions(business.role).canViewFinancials)redirect("/app");
 return <><BusinessIntelligenceReport/><FinancialPerformanceReport/></>;
}
