import { notFound } from "next/navigation";
import { E2ENavigationHarness } from "@/components/e2e/e2e-navigation-harness";
export const dynamic = "force-dynamic";
export default function E2ENavigationPage() {
 if (process.env.NODE_ENV !== "development" || process.env.RENTFLOW_E2E !== "1") notFound();
 return <E2ENavigationHarness />;
}
