import { notFound } from "next/navigation";
import { M4PaymentsE2EHarness } from "@/components/e2e/m4-payments-e2e-harness";

export const dynamic = "force-dynamic";

export default function M4PaymentsE2EPage() {
  if (process.env.NODE_ENV !== "development" || process.env.RENTFLOW_E2E !== "1") notFound();
  return <M4PaymentsE2EHarness />;
}
