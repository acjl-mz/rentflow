"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type UpcomingReservation = {
  id: string;
  start_at: string;
  end_at: string;
  status: string;
  total_amount: number;
  currency_code: string;
  vehicles: { registration_number: string; make: string; model: string } | null;
  customers: { full_name: string } | null;
};
type Metrics = {
  vehicles: number;
  available_vehicles: number;
  customers: number;
  pending_reservations: number;
  confirmed_reservations: number;
  upcoming_reservations: UpcomingReservation[];
  vehicle_status: { available: number; rented: number; maintenance: number; inactive: number };
};

const dateFormat = new Intl.DateTimeFormat("pt-MZ", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export function BusinessOverview({ businessId }: { businessId: string }) {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setMetrics(null); setError("");
    void fetch("/api/core/dashboard", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Falha ao carregar indicadores.");
        if (active) setMetrics(payload.metrics as Metrics);
      })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Erro inesperado."); });
    return () => { active = false; };
  }, [businessId]);

  return (
    <section className="workspace-overview">
      <div className="workspace-overview-heading">
        <div><span className="workspace-card-kicker">VISÃO OPERACIONAL</span><h2>Resumo do negócio</h2><p>Indicadores dos registos do workspace activo.</p></div>
        <Link href="/app/reservations">Abrir agenda operacional →</Link>
      </div>
      {error ? <p className="workspace-error" role="alert">{error}</p> : !metrics ? <p>A carregar indicadores…</p> : <>
        <div className="workspace-metric-grid">
          <article><span>Viaturas registadas</span><strong>{metrics.vehicles}</strong><small>{metrics.available_vehicles} disponíveis no estado operacional</small></article>
          <article><span>Clientes</span><strong>{metrics.customers}</strong><small>Registos neste negócio</small></article>
          <article><span>Reservas pendentes</span><strong>{metrics.pending_reservations}</strong><small>Aguardam decisão operacional</small></article>
          <article><span>Reservas confirmadas</span><strong>{metrics.confirmed_reservations}</strong><small>Compromissos activos</small></article>
        </div>
        <div className="workspace-overview-lower">
          <article className="workspace-overview-card"><h3>Estado da frota</h3><div className="fleet-status-list">
            {Object.entries({ "Disponíveis": metrics.vehicle_status.available, "Alugadas": metrics.vehicle_status.rented, "Em manutenção": metrics.vehicle_status.maintenance, "Inactivas": metrics.vehicle_status.inactive }).map(([label, value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}
          </div></article>
          <article className="workspace-overview-card"><h3>Próximas reservas</h3>
            {metrics.upcoming_reservations.length === 0 ? <p>Não existem reservas futuras pendentes ou confirmadas.</p> : <div className="upcoming-reservation-list">{metrics.upcoming_reservations.map((item) => <div key={item.id}><span><b>{item.vehicles?.registration_number ?? "Viatura"}</b><small>{item.customers?.full_name ?? "Cliente não associado"}</small></span><span><b>{dateFormat.format(new Date(item.start_at))}</b><small>{item.status === "pending" ? "Pendente" : "Confirmada"}</small></span></div>)}</div>}
          </article>
        </div>
      </>}
    </section>
  );
}
