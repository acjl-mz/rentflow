"use client";

import { useCallback, useEffect, useState } from "react";

type Member = {
  id: string; user_id: string; role: string; status: string; created_at: string; joined_at: string | null;
  profiles: { full_name: string | null; phone: string | null } | null;
};
const roleLabels: Record<string, string> = { owner: "Proprietário", admin: "Administrador", manager: "Gestor", operations: "Operações", finance: "Financeiro", viewer: "Consulta" };
const statusLabels: Record<string, string> = { active: "Activo", invited: "Convidado", suspended: "Suspenso", revoked: "Revogado" };

export function BusinessTeam() {
  const [members, setMembers] = useState<Member[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [canAssignAdmin, setCanAssignAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/core/business-members", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível carregar a equipa.");
      setMembers(payload.members ?? []);
      setCurrentUserId(payload.currentUserId ?? "");
      setCanAssignAdmin(payload.canAssignAdmin === true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Erro de comunicação.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function update(userId: string, patch: { role?: string; status?: string }) {
    setBusy(userId); setError(""); setSuccess("");
    try {
      const response = await fetch("/api/core/business-members", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, ...patch }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível actualizar o membro.");
      setSuccess("Membro actualizado.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Erro de comunicação.");
    } finally { setBusy(""); }
  }

  if (loading) return <section className="workspace-card"><p>A carregar equipa…</p></section>;

  return <section className="workspace-card">
    <span className="workspace-card-kicker">ACESSO AO NEGÓCIO</span>
    <h2>Equipa e permissões</h2>
    <p>Consulte os membros e ajuste as funções ou o estado de acesso. A atribuição de administradores é exclusiva do proprietário.</p>
    {error && <p className="workspace-error" role="alert">{error}</p>}
    {success && <p className="workspace-success" role="status">{success}</p>}
    {members.length === 0 ? <div className="workspace-empty"><h3>Sem membros registados</h3><p>Ainda não existem membros associados a este negócio.</p></div> :
      <div className="business-team-list">{members.map((member) => {
        const isSelf = member.user_id === currentUserId;
        const locked = member.role === "owner" || isSelf || (member.role === "admin" && !canAssignAdmin);
        return <article className="business-team-member" key={member.id}>
          <div className="business-team-identity">
            <strong>{member.profiles?.full_name || "Utilizador sem nome"}</strong>
            <span>{member.profiles?.phone || member.user_id}</span>
            <small>{roleLabels[member.role] || member.role} · {statusLabels[member.status] || member.status}</small>
          </div>
          <div className="business-team-actions">
            <label>Função
              <select aria-label={`Função de ${member.profiles?.full_name || member.user_id}`} disabled={locked || busy === member.user_id}
                value={member.role} onChange={(event) => void update(member.user_id, { role: event.target.value })}>
                {member.role === "owner" && <option value="owner">Proprietário</option>}
                <option value="admin" disabled={!canAssignAdmin}>Administrador</option>
                <option value="manager">Gestor</option><option value="operations">Operações</option>
                <option value="finance">Financeiro</option><option value="viewer">Consulta</option>
              </select>
            </label>
            <label>Estado
              <select aria-label={`Estado de ${member.profiles?.full_name || member.user_id}`} disabled={locked || busy === member.user_id}
                value={member.status} onChange={(event) => void update(member.user_id, { status: event.target.value })}>
                <option value="active">Activo</option><option value="suspended">Suspenso</option><option value="revoked">Revogado</option>
              </select>
            </label>
            {busy === member.user_id && <small>A guardar…</small>}
          </div>
        </article>;
      })}</div>}
  </section>;
}
