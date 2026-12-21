"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  buildMonthCalendar,
  getActiveReservationsForDay,
} from "@/lib/core/reservation-calendar";

type Vehicle = { id: string; registration_number: string; make: string; model: string; daily_rate: number | null; status: string };
type Customer = { id: string; full_name: string };
type Reservation = {
  id: string;
  vehicle_id: string;
  start_at: string;
  end_at: string;
  status: string;
  billable_days: number;
  total_amount: number;
  currency_code: string;
  vehicles: { registration_number: string; make: string; model: string } | null;
  customers: { full_name: string } | null;
};

const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const monthFormatter = new Intl.DateTimeFormat("pt-MZ", { month: "long", year: "numeric" });
const dateFormatter = new Intl.DateTimeFormat("pt-MZ", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export function ReservationManager() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [rows, setRows] = useState<Reservation[]>([]);
  const [vehicle, setVehicle] = useState("");
  const [customer, setCustomer] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState("");

  const load = useCallback(async () => {
    const [vr, cr, rr] = await Promise.all([
      fetch("/api/core/vehicles", { cache: "no-store" }),
      fetch("/api/core/customers", { cache: "no-store" }),
      fetch("/api/core/reservations", { cache: "no-store" }),
    ]);
    const [vj, cj, rj] = await Promise.all([vr.json(), cr.json(), rr.json()]);
    if (!vr.ok || !cr.ok || !rr.ok) throw new Error(vj.error || cj.error || rj.error || "Falha ao carregar dados.");
    setVehicles(vj.vehicles || []);
    setCustomers(cj.customers || []);
    setRows(rj.reservations || []);
    if (!vehicle && vj.vehicles?.[0]) setVehicle(vj.vehicles[0].id);
  }, [vehicle]);

  useEffect(() => {
    void load().catch((e) => setError(e.message));
  }, [load]);

  const calendarDays = useMemo(
    () => buildMonthCalendar(month.getFullYear(), month.getMonth()),
    [month],
  );
  const selectedReservations = useMemo(
    () => selectedDate ? getActiveReservationsForDay(rows, selectedDate) : [],
    [rows, selectedDate],
  );

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const startDate = new Date(start);
      const endDate = new Date(end);
      if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime()) || endDate <= startDate) {
        throw new Error("O período da reserva é inválido.");
      }
      const response = await fetch("/api/core/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicle_id: vehicle,
          customer_id: customer || null,
          start_at: startDate.toISOString(),
          end_at: endDate.toISOString(),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Falha ao criar reserva.");
      setStart("");
      setEnd("");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Erro inesperado.");
    } finally {
      setBusy(false);
    }
  }

  async function change(id: string, status: string) {
    setError("");
    try {
      const response = await fetch("/api/core/reservations/" + id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Falha ao actualizar reserva.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Erro inesperado.");
    }
  }

  function moveMonth(offset: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
    setSelectedDate("");
  }

  return (
    <section className="reservation-workspace">
      {error && <p className="workspace-error" role="alert">{error}</p>}
      <article className="workspace-card reservation-calendar-card">
        <div className="reservation-calendar-heading">
          <div>
            <span className="workspace-card-kicker">DISPONIBILIDADE DA FROTA</span>
            <h2>{monthFormatter.format(month)}</h2>
            <p>Consulte os dias ocupados por reservas pendentes ou confirmadas.</p>
          </div>
          <div className="reservation-calendar-controls">
            <button type="button" className="secondary-button" onClick={() => moveMonth(-1)} aria-label="Mês anterior">‹</button>
            <button type="button" className="secondary-button" onClick={() => { setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSelectedDate(""); }}>Hoje</button>
            <button type="button" className="secondary-button" onClick={() => moveMonth(1)} aria-label="Mês seguinte">›</button>
          </div>
        </div>
        <div className="reservation-calendar-grid" role="grid" aria-label="Calendário de disponibilidade">
          {weekdays.map((day) => <div className="reservation-weekday" role="columnheader" key={day}>{day}</div>)}
          {calendarDays.map((day) => {
            const reservations = getActiveReservationsForDay(rows, day.key);
            const active = selectedDate === day.key;
            return (
              <button
                type="button"
                role="gridcell"
                key={day.key}
                className={`reservation-calendar-day${day.inCurrentMonth ? "" : " is-outside"}${active ? " is-selected" : ""}${reservations.length ? " has-reservations" : ""}`}
                aria-pressed={active}
                aria-label={`${day.key}, ${reservations.length} reserva(s) activa(s)`}
                onClick={() => setSelectedDate(active ? "" : day.key)}
              >
                <span className="reservation-day-number">{day.day}</span>
                {reservations.length > 0 && <span className="reservation-day-count">{reservations.length} {reservations.length === 1 ? "reserva" : "reservas"}</span>}
              </button>
            );
          })}
        </div>
        <div className="reservation-calendar-legend">
          <span><i className="reservation-legend-dot" /> Dias com reservas activas</span>
          <span>Seleccione um dia para consultar as reservas.</span>
        </div>
        {selectedDate && (
          <div className="reservation-selected-day">
            <h3>Reservas de {selectedDate}</h3>
            {selectedReservations.length === 0 ? <p>Não existem reservas activas neste dia.</p> : selectedReservations.map((reservation) => (
              <div className="reservation-selected-item" key={reservation.id}>
                <b>{reservation.vehicles?.registration_number || "Viatura"}</b>
                <span>{reservation.customers?.full_name || "Cliente não associado"}</span>
                <small>{dateFormatter.format(new Date(reservation.start_at))} — {dateFormatter.format(new Date(reservation.end_at))}</small>
              </div>
            ))}
          </div>
        )}
      </article>

      <section className="workspace-grid reservation-lower-grid">
        <article className="workspace-card workspace-primary">
          <span className="workspace-card-kicker">AGENDA OPERACIONAL</span>
          <h2>{rows.length} reserva(s)</h2>
          {rows.length === 0 ? <p>Ainda não existem reservas.</p> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>VIATURA</th><th>CLIENTE</th><th>INÍCIO</th><th>FIM</th><th>DIAS</th><th>TOTAL</th><th>ESTADO</th><th>ACÇÃO</th></tr></thead>
                <tbody>{rows.map((reservation) => (
                  <tr key={reservation.id}>
                    <td><b>{reservation.vehicles?.registration_number || "—"}</b><small>{reservation.vehicles?.make} {reservation.vehicles?.model}</small></td>
                    <td>{reservation.customers?.full_name || "—"}</td>
                    <td>{dateFormatter.format(new Date(reservation.start_at))}</td>
                    <td>{dateFormatter.format(new Date(reservation.end_at))}</td>
                    <td>{reservation.billable_days}</td>
                    <td>{Number(reservation.total_amount).toLocaleString("pt-MZ")} {reservation.currency_code}</td>
                    <td>{reservation.status}</td>
                    <td>
                      {reservation.status === "pending" ? <>
                        <button type="button" className="secondary-button" onClick={() => void change(reservation.id, "confirmed")}>Confirmar</button>{" "}
                        <button type="button" className="secondary-button" onClick={() => void change(reservation.id, "cancelled")}>Cancelar</button>
                      </> : reservation.status === "confirmed" ? (
                        <button type="button" className="secondary-button" onClick={() => void change(reservation.id, "completed")}>Concluir</button>
                      ) : "—"}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </article>

        <article className="workspace-card">
          <span className="workspace-card-kicker">NOVA RESERVA</span>
          <h2>Verificar e reservar</h2>
          <form className="business-form" onSubmit={create}>
            <label>Viatura<select required value={vehicle} onChange={(event) => setVehicle(event.target.value)}><option value="">Seleccione</option>{vehicles.filter((item) => item.status === "available").map((item) => <option key={item.id} value={item.id}>{item.registration_number} · {item.make} {item.model} · {item.daily_rate ?? "Sem tarifa"} MZN/dia</option>)}</select></label>
            <label>Cliente<select value={customer} onChange={(event) => setCustomer(event.target.value)}><option value="">Sem cliente associado</option>{customers.map((item) => <option key={item.id} value={item.id}>{item.full_name}</option>)}</select></label>
            <label>Início<input type="datetime-local" required value={start} onChange={(event) => setStart(event.target.value)} /></label>
            <label>Fim<input type="datetime-local" required value={end} onChange={(event) => setEnd(event.target.value)} /></label>
            <button className="auth-submit" disabled={busy || !vehicle}>{busy ? "A guardar…" : "Criar reserva"}</button>
          </form>
        </article>
      </section>
    </section>
  );
}
