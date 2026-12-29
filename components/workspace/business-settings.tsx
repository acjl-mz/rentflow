"use client";

import { useEffect, useState, type FormEvent } from "react";

type Business = {
  id: string; name: string; legal_name: string | null; business_type: string;
  country_code: string; currency_code: string; timezone: string;
};
const empty: Business = { id: "", name: "", legal_name: "", business_type: "rental_operator", country_code: "MZ", currency_code: "MZN", timezone: "Africa/Maputo" };

export function BusinessSettings() {
  const [business, setBusiness] = useState<Business>(empty);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let mounted = true;
    void fetch("/api/core/business-settings", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Não foi possível carregar o negócio.");
        if (mounted) { setBusiness({ ...empty, ...payload.business }); setCanManage(payload.canManage === true); }
      })
      .catch((cause) => { if (mounted) setError(cause instanceof Error ? cause.message : "Erro de comunicação."); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  function update<K extends keyof Business>(key: K, value: Business[K]) {
    setBusiness((current) => ({ ...current, [key]: value }));
    setSuccess("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch("/api/core/business-settings", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: business.name, legal_name: business.legal_name || null,
          business_type: business.business_type, country_code: business.country_code,
          currency_code: business.currency_code, timezone: business.timezone,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível guardar as configurações.");
      setBusiness({ ...empty, ...payload.business });
      setSuccess("Perfil empresarial actualizado.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Erro de comunicação.");
    } finally { setSaving(false); }
  }

  if (loading) return <section className="workspace-card"><p>A carregar perfil empresarial…</p></section>;

  return <section className="workspace-grid">
    <article className="workspace-card workspace-primary">
      <span className="workspace-card-kicker">IDENTIDADE EMPRESARIAL</span>
      <h2>Dados do negócio</h2>
      <p>Informação central usada no workspace, nas operações e nos documentos do negócio.</p>
      {error && <p className="workspace-error" role="alert">{error}</p>}
      {success && <p className="workspace-success" role="status">{success}</p>}
      <form className="business-form" onSubmit={save}>
        <label>Nome comercial
          <input required minLength={2} maxLength={160} disabled={!canManage} value={business.name} onChange={(e) => update("name", e.target.value)} />
        </label>
        <label>Nome legal
          <input maxLength={180} disabled={!canManage} value={business.legal_name ?? ""} onChange={(e) => update("legal_name", e.target.value)} />
        </label>
        <label>Tipo de negócio
          <select disabled={!canManage} value={business.business_type} onChange={(e) => update("business_type", e.target.value)}>
            <option value="rental_operator">Operador rent-a-car / empresa</option>
            <option value="individual_owner">Proprietário individual</option>
          </select>
        </label>
        <label>País (código ISO)
          <input required minLength={2} maxLength={2} disabled={!canManage} value={business.country_code} onChange={(e) => update("country_code", e.target.value.toUpperCase())} />
        </label>
        <label>Moeda operacional
          <input required minLength={3} maxLength={3} disabled={!canManage} value={business.currency_code} onChange={(e) => update("currency_code", e.target.value.toUpperCase())} />
        </label>
        <label>Fuso horário
          <select disabled={!canManage} value={business.timezone} onChange={(e) => update("timezone", e.target.value)}>
            <option value="Africa/Maputo">África/Maputo</option>
            <option value="Africa/Johannesburg">África/Johannesburgo</option>
            <option value="Africa/Harare">África/Harare</option>
            <option value="UTC">UTC</option>
          </select>
        </label>
        {canManage && <button className="auth-submit" disabled={saving || business.name.trim().length < 2}>{saving ? "A guardar…" : "Guardar configurações"}</button>}
      </form>
      {!canManage && <p>O seu perfil tem acesso de consulta. Contacte o proprietário ou administrador para alterar estes dados.</p>}
    </article>
    <article className="workspace-card">
      <span className="workspace-card-kicker">CONFIGURAÇÃO ACTIVA</span>
      <h2>Parâmetros do workspace</h2>
      <div className="active-business">
        <span>IDENTIFICADOR DO NEGÓCIO</span><b>{business.id}</b>
        <small>{business.currency_code} · {business.timezone} · {business.country_code}</small>
      </div>
      <p>As configurações são aplicadas ao negócio seleccionado. Os preços já registados em reservas mantêm a respectiva fotografia de tarifa.</p>
    </article>
  </section>;
}
