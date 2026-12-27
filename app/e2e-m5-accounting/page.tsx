import { notFound } from "next/navigation";
import { AccountingManager } from "@/components/workspace/accounting-manager";
export const dynamic="force-dynamic";
export default function M5AccountingE2EPage(){
 if(process.env.NODE_ENV!=="development"||process.env.RENTFLOW_E2E!=="1")notFound();
 return <main className="workspace-home"><div className="workspace-intro"><span className="auth-eyebrow">RENTFLOW BUSINESS · M5 E2E</span><h1>Contabilidade e liquidações</h1><p>Ledger, beneficiários, reconciliação e histórico contabilístico. Ambiente de teste sem movimentação de fundos.</p></div><AccountingManager currency="MZN" canVerifyBeneficiaries canManageSettlement/></main>;
}
