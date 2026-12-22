import { VerificationResult } from "@/components/rental/verification-result";
export const dynamic="force-dynamic";
export default async function VerifyPage({params}:{params:Promise<{token:string}>}){
 const {token}=await params;
 return <main className="workspace-home"><VerificationResult token={token}/></main>;
}