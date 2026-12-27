"use client";
import { useState } from "react";
import { VehicleManager } from "@/components/workspace/vehicle-manager";
import { CustomerManager } from "@/components/workspace/customer-manager";
import { ReservationManager } from "@/components/workspace/reservation-manager";

type Section = "fleet" | "customers" | "reservations";
export function E2EWorkspaceHarness() {
  const [section, setSection] = useState<Section>("fleet");
  return (
    <main className="workspace-home" data-testid="e2e-workspace">
      <div className="workspace-intro">
        <span className="auth-eyebrow">RENTFLOW · TESTE INTEGRADO</span>
        <h1>Workspace operacional</h1>
        <p>Ambiente isolado de testes automatizados; não utiliza dados de produção.</p>
      </div>
      <nav aria-label="Módulos operacionais" className="workspace-pill-row">
        <button type="button" aria-pressed={section === "fleet"} onClick={() => setSection("fleet")}>Frota</button>
        <button type="button" aria-pressed={section === "customers"} onClick={() => setSection("customers")}>Clientes</button>
        <button type="button" aria-pressed={section === "reservations"} onClick={() => setSection("reservations")}>Reservas</button>
      </nav>
      {section === "fleet" ? <VehicleManager /> : section === "customers" ? <CustomerManager /> : <ReservationManager />}
    </main>
  );
}