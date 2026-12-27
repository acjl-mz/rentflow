"use client";
import { ReservationExtensionTools } from "@/components/workspace/reservation-extension-tools";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { buildMonthCalendar, formatLocalDateTimeInput, getActiveReservationsForDay } from "@/lib/core/reservation-calendar";

type Vehicle = { id: string; registration_number: string; make: string; model: string; daily_rate: number | null; status: string };
type Customer = { id: string; full_name: string };
type Reservation = {
  id: string; vehicle_id: string; customer_id: string | null; start_at: string; end_at: string; status: string;
  billable_days: number; total_amount: number; currency_code: string;
  vehicles: { registration_number: string; make: string; model: string } | null;
  customers: { full_name: string } | null;
};

const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const monthFormatter = new Intl.DateTimeFormat("pt-MZ", { month: "long", year: "numeric" });
const dateFormatter = new Intl.DateTimeFormat("pt-MZ", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const statusLabels: Record<string, string> = { pending: "Pendente", confirmed: "Confirmada", cancelled: "Cancelada", completed: "Concluída" };

export function ReservationManager() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [rows, setRows] = useState<Reservation[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [vehicle, setVehicle] = useState("");
  const [customer, setCustomer] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState("");
  const [calendarVehicle, setCalendarVehicle] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [vr, cr, rr] = await Promise.all([
        fetch("/api/core/vehicles", { cache: "no-store" }),
        fetch("/api/core/customers", { cache: "no-store" }),
        fetch("/api/core/reservations", { cache: "no-store" }),
      ]);
      const [vj, cj, rj] = await Promise.all([vr.json(), cr.json(), rr.json()]);
      if (!vr.ok || !cr.ok || !rr.ok) throw new Error(vj.error || cj.error || rj.error || "Falha ao carregar dados.");
      const vehicleRows = (vj.vehicles ?? []) as Vehicle[];
      setVehicles(vehicleRows);
      setCustomers((cj.customers ?? []) as Customer[]);
      setRows((rj.reservations ?? []) as Reservation[]);
      setCanManage(rj.permissions?.canManageReservations === true);
      setVehicle((current) => current || vehicleRows.find((item) => item.status === "available")?.id || "");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load().catch((cause) => setError(cause instanceof Error ? cause.message : "Falha ao carregar reservas."));
  }, [load]);

  const calendarDays = useMemo(() => buildMonthCalendar(month.getFullYear(), month.getMonth()), [month]);
  const calendarRows = useMemo(
    () => calendarVehicle === "all" ? rows : rows.filter((item) => item.vehicle_id === calendarVehicle),
    [rows, calendarVehicle],
  );
  const selectedReservations = useMemo(
    () => selectedDate ? getActiveReservationsForDay(calendarRows, selectedDate) : [],
    [calendarRows, selectedDate],
  );
  const dayVehicles = useMemo(() => {
    const occupied = new Set(selectedReservations.map((item) => item.vehicle_id));
    return vehicles.filter((item) => item.status === "available" && !occupied.has(item.id));
  }, [vehicles, selectedReservations]);
  const filteredRows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt");
    return rows.filter((item) => {
      const matchesStatus = statusFilter === "all" || (statusFilter === "active" ? ["pending", "confirmed"].includes(item.status) : item.status === statusFilter);
      const matchesVehicle = calendarVehicle === "all" || item.vehicle_id === calendarVehicle;
      const haystack = [item.vehicles?.registration_number, item.vehicles?.make, item.vehicles?.model, item.customers?.full_name].join(" ").toLocaleLowerCase("pt");
      return matchesStatus && matchesVehicle && (!term || haystack.includes(term));
    });
  }, [rows, statusFilter, calendarVehicle, search]);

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
      const response = await fetch(editing ? "/api/core/reservations/" + editing.id : "/api/core/reservations", {
        method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicle_id: vehicle, customer_id: customer || null, start_at: startDate.toISOString(), end_at: endDate.toISOString() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Falha ao criar reserva.");
      setStart(""); setEnd(""); setEditing(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Erro inesperado.");
    } finally { setBusy(false); }
  }

  function editReservation(item: Reservation) {
    setEditing(item); setVehicle(item.vehicle_id); setCustomer(item.customer_id ?? "");
    setStart(formatLocalDateTimeInput(item.start_at)); setEnd(formatLocalDateTimeInput(item.end_at));
  }

  function resetForm() {
    setEditing(null); setStart(""); setEnd(""); setCustomer("");
    setVehicle(vehicles.find((item) => item.status === "available")?.id ?? "");
  }

  async function change(id: string, status: "confirmed" | "cancelled" | "completed") {
    setError("");
    try {
      const response = await fetch("/api/core/reservations/" + id, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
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
            <p>Consulte a ocupação por viatura e identifique disponibilidade diária.</p>
          </div>
          <div className="reservation-calendar-controls">
            <button type="button" className="secondary-button" onClick={() => moveMonth(-1)} aria-label="Mês anterior">‹</button>
            <button type="button" className="secondary-button" onClick={() => { setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSelectedDate(""); }}>Hoje</button>
            <button type="button" className="secondary-button" onClick={() => moveMonth(1)} aria-label="Mês seguinte">›</button>
          </div>
        </div>
        <label className="reservation-filter-label">Consultar disponibilidade de
          <select value={calendarVehicle} onChange={(event) => { setCalendarVehicle(event.target.value); setSelectedDate(""); }}>
            <option value="all">Toda a frota</option>
            {vehicles.map((item) => <option key={item.id} value={item.id}>{item.registration_number} · {item.make} {item.model}</option>)}
          </select>
        </label>
        <div className="reservation-calendar-grid" role="grid" aria-label="Calendário de disponibilidade">
          {weekdays.map((day) => <div className="reservation-weekday" role="columnheader" key={day}>{day}</div>)}
          {calendarDays.map((day) => {
            const reservations = getActiveReservationsForDay(calendarRows, day.key);
            const active = selectedDate === day.key;
            return (
              <button type="button" key={day.key}
                className={`reservation-calendar-day${day.inCurrentMonth ? "" : " is-outside"}${active ? " is-selected" : ""}${reservations.length ? " has-reservations" : ""}`}
                aria-pressed={active} aria-label={`${day.key}, ${reservations.length} reserva(s) activa(s)`}
                onClick={() => setSelectedDate(active ? "" : day.key)}>
                <span className="reservation-day-number">{day.day}</span>
                {reservations.length > 0 && <span className="reservation-day-count">{reservations.length} {reservations.length === 1 ? "reserva" : "reservas"}</span>}
              </button>
            );
          })}
        </div>
        <div className="reservation-calendar-legend">
          <span><i className="reservation-legend-dot" /> Dias com reservas pendentes ou confirmadas</span>
          <span>Os dias sem marcação não têm reservas activas para o filtro seleccionado.</span>
        </div>
        {selectedDate && (
          <div className="reservation-selected-day">
            <h3>Disponibilidade de {selectedDate}</h3>
            <p>{selectedReservations.length} reserva(s) activa(s) · {dayVehicles.length} viatura(s) operacionalmente disponível(is)</p>
            {selectedReservations.map((item) => (
              <div className="reservation-selected-item" key={item.id}>
                <b>{item.vehicles?.registration_number || "Viatura"}</b>
                <span>{item.customers?.full_name || "Cliente não associado"}</span>
                <small>{dateFormatter.format(new Date(item.start_at))} — {dateFormatter.format(new Date(item.end_at))}</small>
              </div>
            ))}
            {selectedReservations.length === 0 && <p>Não existem reservas activas para este dia.</p>}
          </div>
        )}
      </article>

      <section className="workspace-grid reservation-lower-grid">
        <article className="workspace-card workspace-primary">
          <div className="reservation-list-heading">
            <div><span className="workspace-card-kicker">AGENDA OPERACIONAL</span><h2>{filteredRows.length} reserva(s)</h2><div className="reservation-status-summary"><span><b>{rows.filter(item=>["pending","confirmed"].includes(item.status)).length}</b> activas</span><span><b>{rows.filter(item=>item.status==="pending").length}</b> pendentes</span><span><b>{rows.filter(item=>item.status==="confirmed").length}</b> confirmadas</span></div></div>
            <label>Estado
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="active">Activas</option><option value="pending">Pendentes</option><option value="confirmed">Confirmadas</option><option value="cancelled">Canceladas</option><option value="completed">Concluídas</option><option value="all">Todas</option>
              </select>
            </label>
          </div>
          <label className="reservation-search">Pesquisar viatura ou cliente<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Matrícula, marca, modelo ou nome"/></label>
          {loading ? <p>A carregar reservas…</p> : filteredRows.length === 0 ? <div className="workspace-empty"><b>{rows.length===0?"Ainda não existem reservas.":"Nenhuma reserva corresponde aos filtros."}</b><p>{rows.length===0?"Crie uma reserva depois de registar viaturas e clientes.":"Altere o estado, a viatura ou a pesquisa para consultar outros registos."}</p></div> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>VIATURA</th><th>CLIENTE</th><th>INÍCIO</th><th>FIM</th><th>DIAS</th><th>TOTAL</th><th>ESTADO</th><th>ACÇÃO</th><th>EXTENSÕES</th></tr></thead>
                <tbody>{filteredRows.map((item) => (
                  <tr key={item.id}>
                    <td><b>{item.vehicles?.registration_number || "—"}</b><small>{item.vehicles?.make} {item.vehicles?.model}</small></td>
                    <td>{item.customers?.full_name || "—"}</td>
                    <td>{dateFormatter.format(new Date(item.start_at))}</td>
                    <td>{dateFormatter.format(new Date(item.end_at))}</td>
                    <td>{item.billable_days}</td>
                    <td>{Number(item.total_amount).toLocaleString("pt-MZ")} {item.currency_code}</td>
                    <td>{statusLabels[item.status] ?? "Estado em actualização"}</td>
                    <td>{canManage && item.status === "pending" ? <>
                      <button type="button" className="secondary-button" disabled={busy} onClick={() => editReservation(item)}>Editar</button>{" "}
                      <button type="button" className="secondary-button" disabled={busy} onClick={() => void change(item.id, "confirmed")}>Confirmar</button>{" "}
                      <button type="button" className="secondary-button" disabled={busy} onClick={() => void change(item.id, "cancelled")}>Cancelar</button>
                    </> : canManage && item.status === "confirmed" ? <>
                      <button type="button" className="secondary-button" disabled={busy} onClick={() => void change(item.id, "completed")}>Concluir</button>{" "}
                      <button type="button" className="secondary-button" disabled={busy} onClick={() => void change(item.id, "cancelled")}>Cancelar</button>
                    </> : "—"}</td>
                    <td><ReservationExtensionTools reservationId={item.id} currentEndAt={item.end_at} reservationStatus={item.status}/></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </article>

        {canManage && <article className="workspace-card">
          <span className="workspace-card-kicker">{editing ? "EDITAR RESERVA" : "NOVA RESERVA"}</span>
          <h2>{editing ? "Actualizar reserva pendente" : "Verificar e reservar"}</h2>
          <form className="business-form" onSubmit={create}>
            <label>Viatura<select required value={vehicle} onChange={(event) => setVehicle(event.target.value)}><option value="">Seleccione</option>{vehicles.filter((item) => item.status === "available").map((item) => <option key={item.id} value={item.id}>{item.registration_number} · {item.make} {item.model} · {item.daily_rate ?? "Sem tarifa"} MZN/dia</option>)}</select></label>
            <label>Cliente<select value={customer} onChange={(event) => setCustomer(event.target.value)}><option value="">Sem cliente associado</option>{customers.map((item) => <option key={item.id} value={item.id}>{item.full_name}</option>)}</select></label>
            <label>Início<input type="datetime-local" required value={start} onChange={(event) => setStart(event.target.value)} /></label>
            <label>Fim<input type="datetime-local" required value={end} onChange={(event) => setEnd(event.target.value)} /></label>
            <button className="auth-submit" disabled={busy || !vehicle}>{busy ? "A guardar…" : editing ? "Guardar alterações" : "Criar reserva"}</button>
            {editing && <button type="button" className="secondary-button" disabled={busy} onClick={resetForm}>Cancelar edição</button>}
          </form>
        </article>}
      </section>
    </section>
  );
}
