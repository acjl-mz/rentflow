"use client";

import { WorkspaceNavigation } from "@/components/workspace/workspace-navigation";
import { getWorkspaceNavigationItems } from "@/lib/core/workspace-navigation";

const roles = [
  { id: "owner", label: "Owner", role: "owner", isGlobalAdmin: false },
  { id: "manager", label: "Manager", role: "manager", isGlobalAdmin: false },
  { id: "finance", label: "Finance", role: "finance", isGlobalAdmin: false },
  { id: "operations", label: "Operations", role: "operations", isGlobalAdmin: false },
  { id: "viewer", label: "Viewer", role: "viewer", isGlobalAdmin: false },
  { id: "global-admin", label: "Global admin", role: null, isGlobalAdmin: true },
] as const;

export function E2ENavigationHarness({ roleFilter }: { roleFilter?: string }) {
  const visibleRoles = roleFilter ? roles.filter((role) => role.id === roleFilter) : roles;
  return (
    <main className="workspace-home" data-testid="e2e-navigation">
      <div className="workspace-intro">
        <span className="auth-eyebrow">RENTFLOW · TESTE DE NAVEGAÇÃO</span>
        <h1>Menus por perfil</h1>
        <p>Ambiente isolado para validar a navegação responsiva e permissões de acesso.</p>
      </div>
      <div className="workspace-grid">
        {visibleRoles.map((role) => (
          <section className="workspace-card" data-testid={`role-${role.id}`} key={role.id}>
            <span className="workspace-card-kicker">PERFIL</span>
            <h2>{role.label}</h2>
            <WorkspaceNavigation items={getWorkspaceNavigationItems(role.role, role.isGlobalAdmin)} />
          </section>
        ))}
      </div>
    </main>
  );
}
