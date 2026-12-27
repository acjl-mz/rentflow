import { notFound } from "next/navigation";
import { E2EWorkspaceHarness } from "@/components/e2e/e2e-workspace-harness";
export const dynamic="force-dynamic";
export default function E2EWorkspacePage(){
 if(process.env.NODE_ENV!=="development"||process.env.RENTFLOW_E2E!=="1")notFound();
 return <E2EWorkspaceHarness/>;
}