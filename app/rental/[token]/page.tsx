import { notFound } from "next/navigation";
import { RentalCustomerPortal } from "@/components/rental/customer-portal";
import { CustomerPaymentsPortal } from "@/components/rental/customer-payments";
export const dynamic="force-dynamic";
export default async function RentalAccessPage({params}:{params:Promise<{token:string}>}){
 const {token}=await params;
 if(!/^[A-Za-z0-9_-]{40,64}$/.test(token))notFound();
 return <main className="workspace-home" aria-label="Portal do locatário"><RentalCustomerPortal token={token}/><CustomerPaymentsPortal token={token}/></main>;
}
