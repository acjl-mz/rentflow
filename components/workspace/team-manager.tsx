"use client";

import { useCallback, useEffect, useState } from "react";

type Member = {
  id: string;
  user_id: string;
  role: string;
  status: "active" | "suspended" | "revoked";
  created_at: string;
  joined_at: string | null;
  profiles?: { full_name?: string | null; phone?: string | null } | { full_name?: string | null; phone?: string | null }[] | null;
};
const roleLabels: Record<string, string> = {
  owner: "Proprietário", admin: "Administrador", manager: "Gestor",
  operations: "Operações", finance: "Financeiro", viewer: "Consulta",
};
const statusLabels: Record<string, string> = {
  active: "Activo", suspended: "Suspenso", revoked: "Revogado",
};

export function TeamManager() {
  const [members, setMembers] = useState<Member[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [canAssignAdmin, setCanAssignAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/core/business-members", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível carregar a equipa.");
      setMembers(Array.isArray(payload.members) ? payload.members : []);
      setCurrentUserId(typeof payload.currentUserId === "string" ? payload.currentUserId : "");
      setCanAssignAdmin(payload.canAssignAdmin === true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Erro de comunicação.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function update(userId: string, patch: { role?: string; status?: Member["status"] }) {
    setBusy(userId); setError(""); setNotice("");
    try {
      const response = await fetch("/api/core/business-members", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, ...patch }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível actualizar o membro.");
      setNotice("Permissões do membro actualizadas.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Erro de comunicação.");
    } finally { setBusy(""); }
  }

  return <section className="workspace-grid">
    <article className="workspace-card workspace-primary">
      <span className="workspace-card-kicker">ACESSO AO NEGÓCIO</span>
      <h2>Membros e permissões</h2>
      <p>Consulte os membros associados ao negócio e ajuste funções ou estado de acesso. As alterações são aplicadas no servidor.</p>
      {error && <p className="workspace-error" role="alert">{error}</p>}
      {notice && <p className="workspace-success" role="status">{notice}</p>}
      {loading ? <p>A carregar membros…</p> : members.length === 0 ? (
        <div className="workspace-empty"><b>Ainda não existem membros adicionais.</b><small>O proprietário do negócio aparece quando a associação estiver activa.</small></div>
      ) : <div className="table-wrap"><table>
        <thead><tr><th>Membro</th><th>Função</th><th>Estado</th><th>Acções</th></tr></thead>
        <tbody>{members.map((member) => {
          const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
          const isSelf = member.user_id === currentUserId;
          const protectedOwner = member.role === "owner";
          const disabled = Boolean(busy) || isSelf || protectedOwner;
          return <tr key={member.id}>
            <td><b>{profile?.full_name || "Utilizador"}</b><small>{profile?.phone || member.user_id}</small></td>
            <td><select aria-label={`Função de ${profile?.full_name || member.user_id}`} disabled={disabled || (member.role === "admin" && !canAssignAdmin)} value={member.role}
              onChange={(event) => void update(member.user_id, { role: event.target.value })}>
              {Object.entries(roleLabels).filter(([role]) => role !== "owner" && (role !== "admin" || canAssignAdmin || member.role === "admin")).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
            </select></td>
            <td><span className={`status ${member.status === "active" ? "confirmed" : member.status === "suspended" ? "pending" : "review"}`}>{statusLabels[member.status] || member.status}</span></td>
            <td>{protectedOwner || isSelf ? <small>Protegido</small> : <select aria-label={`Estado de ${profile?.full_name || member.user_id}`} disabled={Boolean(busy)} value={member.status}
              onChange={(event) => void update(member.user_id, { status: event.target.value as Member["status"] })}>
              <option value="active">Activo</option><option value="suspended">Suspender</option><option value="revoked">Revogar</option>
            </select>}</td>
          </tr>;
        })}</tbody>
      </table></div>}
    </article>
    <article className="workspace-card">
      <span className="workspace-card-kicker">MODELO DE ACESSO</span>
      <h2>Controlo por função</h2>
      <p><b>Proprietário:</b> controlo integral e atribuição de administradores.</p>
      <p><b>Administrador:</b> gestão empresarial e da equipa, sem poder substituir o proprietário.</p>
      <p><b>Gestor:</b> gestão operacional e financeira conforme permissões.</p>
      <p><b>Operações / Financeiro / Consulta:</b> acesso limitado às respectivas tarefas.</p>
      <p>Convites de novos utilizadores ainda não estão disponíveis nesta interface; esta área gere apenas membros já associados ao negócio.</p>
    </article>
  </section>;
}
