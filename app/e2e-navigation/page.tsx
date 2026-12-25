import { notFound } from "next/navigation";
import { E2ENavigationHarness } from "@/components/e2e/e2e-navigation-harness";
export const dynamic = "force-dynamic";
export default async function E2ENavigationPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
 if (process.env.NODE_ENV !== "development" || process.env.RENTFLOW_E2E !== "1") notFound();
 const { role } = await searchParams;
 return <E2ENavigationHarness roleFilter={role} />;
}
