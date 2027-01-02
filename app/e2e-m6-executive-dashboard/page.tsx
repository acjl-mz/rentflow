import {notFound} from "next/navigation";
import {ExecutiveDashboard} from "@/components/workspace/executive-dashboard";
export const dynamic="force-dynamic";
export default function M6ExecutiveDashboardE2EPage(){
 if(process.env.NODE_ENV!=="development"||process.env.RENTFLOW_E2E!=="1")notFound();
 return <main className="workspace-home"><ExecutiveDashboard/></main>;
}
