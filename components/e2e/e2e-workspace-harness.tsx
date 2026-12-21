"use client";
import { useState } from "react";
import { VehicleManager } from "@/components/workspace/vehicle-manager";
import { CustomerManager } from "@/components/workspace/customer-manager";
import { ReservationManager } from "@/components/workspace/reservation-manager";
export function E2EWorkspaceHarness(){
 const [tab,setTab]=useState("fleet");
 return <main className="workspace-home" data-testid="e2e-workspace">
  <h1>Workspace operacional</h1>
  <nav aria-label="Módulos operacionais">
   <button onClick={()=>setTab("fleet")}>Frota</button>
   <button onClick={()=>setTab("customers")}>Clientes</button>
   <button onClick={()=>setTab("reservations")}>Reservas</button>
  </nav>
  {tab==="fleet"?<VehicleManager/>:tab==="customers"?<CustomerManager/>:<ReservationManager/>}
 </main>;
}