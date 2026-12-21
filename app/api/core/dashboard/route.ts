import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {getActiveBusiness} from "@/lib/auth/business-context";
export const dynamic="force-dynamic";
export async function GET(){
 const s=await createClient();const {data:{user},error}=await s.auth.getUser();
 if(error||!user)return NextResponse.json({error:"Autenticação necessária."},{status:401});
 const business=await getActiveBusiness();if(!business)return NextResponse.json({error:"Seleccione um negócio activo."},{status:409});
 const [fleet,available,customers,pending,confirmed]=await Promise.all([
  s.from("vehicles").select("id",{count:"exact",head:true}).eq("business_id",business.id),
  s.from("vehicles").select("id",{count:"exact",head:true}).eq("business_id",business.id).eq("status","available"),
  s.from("customers").select("id",{count:"exact",head:true}).eq("business_id",business.id),
  s.from("reservations").select("id",{count:"exact",head:true}).eq("business_id",business.id).eq("status","pending"),
  s.from("reservations").select("id",{count:"exact",head:true}).eq("business_id",business.id).eq("status","confirmed"),
 ]);
 const failure=[fleet,available,customers,pending,confirmed].find(x=>x.error);
 if(failure)return NextResponse.json({error:"Não foi possível carregar os indicadores do negócio."},{status:500});
 return NextResponse.json({metrics:{vehicles:fleet.count??0,available_vehicles:available.count??0,customers:customers.count??0,pending_reservations:pending.count??0,confirmed_reservations:confirmed.count??0}});
}