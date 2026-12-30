import {notFound} from "next/navigation";
import {ExpenseManager} from "@/components/workspace/expense-manager";
import {ProfitabilityReport} from "@/components/workspace/profitability-report";
export const dynamic="force-dynamic";
export default function M6FinanceE2EPage(){
 if(process.env.NODE_ENV!=="development"||process.env.RENTFLOW_E2E!=="1")notFound();
 return <><ExpenseManager/><ProfitabilityReport/></>;
}
