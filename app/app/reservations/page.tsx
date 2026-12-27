import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {getActiveBusiness} from "@/lib/auth/business-context";
import {ReservationManager} from "@/components/workspace/reservation-manager";
export const dynamic="force-dynamic";
export default async function ReservationsPage(){
 const s=await createClient();const {data:{user},error}=await s.auth.getUser();if(error||!user)redirect("/login");
 const business=await getActiveBusiness();if(!business)redirect("/app");
 return <main className="workspace-home"><div className="workspace-intro"><span className="auth-eyebrow">RENTFLOW BUSINESS · DISPONIBILIDADE</span><h1>Reservas e calendário</h1><p>Disponibilidade e reservas de {business.name}.</p></div><ReservationManager/></main>;
}