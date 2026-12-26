"use client";

import { useCallback, useEffect, useState } from "react";

type Template = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  current_version: number | null;
  updated_at: string;
  rental_contract_template_versions?: { id: string; version_number: number; title: string; published_at: string }[];
};
const dateFormat = new Intl.DateTimeFormat("pt-MZ", { dateStyle: "medium" });

export function ContractTemplateManager() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/core/contract-templates", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Falha ao carregar modelos oficiais.");
      setTemplates(payload.templates ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao carregar modelos oficiais.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  return <section className="contract-template-workspace">
    <article className="workspace-card">
      <span className="workspace-card-kicker">BIBLIOTECA OFICIAL RENTFLOW</span>
      <h2>Modelos contratuais disponibilizados pela plataforma</h2>
      <p>Os modelos e as suas versões são geridos centralmente pelo RentFlow. O negócio selecciona a versão aplicável e preenche os dados da reserva; não cria nem altera o texto-base do contrato.</p>
      {error && <p className="workspace-error" role="alert">{error}</p>}
      <div className="contract-list-heading">
        <div><span className="workspace-card-kicker">CATÁLOGO</span><h2>{templates.length} modelo(s) oficial(is)</h2></div>
        <button className="secondary-button" type="button" disabled={loading} onClick={() => void load()}>Actualizar</button>
      </div>
      {loading ? <p role="status">A carregar biblioteca de modelos…</p> :
        templates.length === 0 ? <p className="workspace-empty">A biblioteca oficial ainda não tem modelos publicados. A emissão de contratos fica indisponível até a administração RentFlow publicar um modelo aprovado.</p> :
        <div className="table-wrap"><table><thead><tr><th>MODELO</th><th>VERSÃO</th><th>PUBLICADO</th></tr></thead><tbody>
          {templates.map((template) => (template.rental_contract_template_versions ?? []).map((version) =>
            <tr key={version.id}><td><b>{template.name}</b><small>{template.description ?? template.status}</small></td><td>{version.title} · v{version.version_number}</td><td>{dateFormat.format(new Date(version.published_at))}</td></tr>
          ))}
        </tbody></table></div>}
    </article>
  </section>;
}
