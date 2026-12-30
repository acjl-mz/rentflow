"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BusinessOverview } from "@/components/workspace/business-overview";

type Business = {
  id: string;
  name: string;
  business_type: string;
  currency_code: string;
  timezone: string;
  role: string;
};

export function BusinessWorkspace({ greeting }: { greeting: string }) {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [type, setType] = useState("rental_operator");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState("");

  const selectBusiness = useCallback(async (businessId: string) => {
    setError("");
    try {
      const response = await fetch("/api/core/active-business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ business_id: businessId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível seleccionar o negócio.");
      setSelected(businessId);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Erro de comunicação.");
    }
  }, [router]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [businessResponse, activeResponse] = await Promise.all([
        fetch("/api/core/businesses", { cache: "no-store" }),
        fetch("/api/core/active-business", { cache: "no-store" }),
      ]);
      const [businessPayload, activePayload] = await Promise.all([
        businessResponse.json(),
        activeResponse.json(),
      ]);
      if (!businessResponse.ok) throw new Error(businessPayload.error || "Não foi possível consultar os negócios.");
      if (!activeResponse.ok) throw new Error(activePayload.error || "Não foi possível consultar o workspace activo.");

      const rows: Business[] = Array.isArray(businessPayload.businesses)
        ? (businessPayload.businesses as unknown[]).filter((business): business is Business => {
            if (!business || typeof business !== "object") return false;
            const row = business as Record<string, unknown>;
            return typeof row.id === "string" && typeof row.name === "string" &&
              typeof row.business_type === "string" && typeof row.currency_code === "string" &&
              typeof row.timezone === "string" && typeof row.role === "string";
          })
        : [];
      setBusinesses(rows);
      const activeId = activePayload.active_business_id as string | null;
      const target = rows.find((business) => business.id === activeId) ?? rows[0];

      if (target) {
        await selectBusiness(target.id);
      } else {
        setSelected("");
        await fetch("/api/core/active-business", { method: "DELETE" });
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Erro de comunicação.");
    } finally {
      setLoading(false);
    }
  }, [selectBusiness]);

  useEffect(() => { void load(); }, [load]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/core/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), business_type: type }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.code ? `${payload.error} (código ${payload.code})` : payload.error || "Não foi possível criar o negócio.");

      setName("");
      const listResponse = await fetch("/api/core/businesses", { cache: "no-store" });
      const listPayload = await listResponse.json();
      if (!listResponse.ok) throw new Error(listPayload.error || "Negócio criado, mas não foi possível actualizar a lista.");
      const refreshedRows: Business[] = Array.isArray(listPayload.businesses)
        ? (listPayload.businesses as unknown[]).filter((business): business is Business => {
            if (!business || typeof business !== "object") return false;
            const row = business as Record<string, unknown>;
            return typeof row.id === "string" && typeof row.name === "string" &&
              typeof row.business_type === "string" && typeof row.currency_code === "string" &&
              typeof row.timezone === "string" && typeof row.role === "string";
          })
        : [];
      setBusinesses(refreshedRows);
      await selectBusiness(payload.business_id as string);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível criar o negócio.");
    } finally {
      setBusy(false);
    }
  }

  const active = businesses.find((business) => business.id === selected);

  return (
    <main className="workspace-home">
      <div className="workspace-intro">
        <span className="auth-eyebrow">RENTFLOW BUSINESS</span>
        <h1>Bem-vindo, {greeting.split("@")[0]}.</h1>
        <p>O centro de comando do seu negócio de aluguer começa aqui.</p>
      </div>
      {error && <p className="workspace-error" role="alert">{error}</p>}
      <section className="workspace-grid">
        <article className="workspace-card workspace-primary">
          <span className="workspace-card-kicker">ESTRUTURA EMPRESARIAL</span>
          <h2>{loading ? "A carregar…" : businesses.length ? "Os seus negócios" : "Registe o seu primeiro negócio"}</h2>
          <p>Cada negócio possui dados isolados e permissões de acesso próprias.</p>
          {loading ? <p>A consultar a sua conta…</p> : businesses.length ? businesses.map((business) => (
            <button key={business.id}
              className={selected === business.id ? "business-option selected" : "business-option"}
              aria-pressed={selected === business.id}
              onClick={() => void selectBusiness(business.id)}>
              <span className="business-avatar">{(business.name.trim()[0] || "N").toUpperCase()}</span>
              <span><b>{business.name}</b><small>{business.business_type === "individual_owner" ? "Proprietário individual" : "Operador rent-a-car"} · {business.role}</small></span>
              <span>{selected === business.id ? "✓" : "→"}</span>
            </button>
          )) : (
            <div className="workspace-empty">
              <b>Ainda não existe um negócio associado.</b>
              <small>Registe o primeiro para activar o seu workspace.</small>
            </div>
          )}
          {active && (
            <div className="active-business">
              <span>WORKSPACE ACTIVO</span>
              <b>{active.name}</b>
              <small>{active.currency_code} · {active.timezone} · {active.role}</small>
            </div>
          )}
        </article>
        <article className="workspace-card">
          <span className="workspace-card-kicker">NOVO WORKSPACE</span>
          <h2>Registar negócio</h2>
          <p>O registo inicial de proprietário, permissões, configurações e auditoria ocorre numa única transacção.</p>
          <form className="business-form" onSubmit={create}>
            <label>Nome do negócio
              <input value={name} onChange={(event) => setName(event.target.value)}
                required minLength={2} maxLength={160} placeholder="Ex.: Maputo Rent-a-Car" />
            </label>
            <label>Tipo de actividade
              <select value={type} onChange={(event) => setType(event.target.value)}>
                <option value="rental_operator">Operador de rent-a-car</option>
                <option value="individual_owner">Proprietário individual</option>
              </select>
            </label>
            <button className="auth-submit" disabled={busy || name.trim().length < 2}>
              {busy ? "A criar…" : "Criar negócio"}
            </button>
          </form>
        </article>
      </section>
      {active && <BusinessOverview businessId={active.id} />}
      <section className="workspace-next">
        <div>
          <span className="workspace-card-kicker">RENTFLOW CORE</span>
          <h2>Uma base integrada para toda a operação.</h2>
          <p>Identidade, multi-tenant, permissões e auditoria estão ligados à base de dados central. Configure o perfil empresarial e acompanhe a frota, os clientes e as reservas no workspace.</p>
        </div>
        <div className="workspace-pill-row">
          <span>Identidade</span><span>Multi-tenant</span><span>Auditoria</span><span>RLS</span>
        </div>
      </section>
    </main>
  );
}
