"use client";

import { WorkspaceNavigation } from "@/components/workspace/workspace-navigation";
import type { WorkspaceNavigationItem } from "@/lib/core/workspace-navigation";

const roles = [
 {id:"owner",label:"Owner",items:[{href:"/app",label:"Workspace"},{href:"/app/fleet",label:"Frota"},{href:"/app/customers",label:"Clientes"},{href:"/app/reservations",label:"Reservas"},{href:"/app/contracts",label:"Contratos"},{href:"/app/payments",label:"Financeiro"},{href:"/app/accounting",label:"Contabilidade"},{href:"/app/expenses",label:"Despesas"},{href:"/app/reports/profitability",label:"Rentabilidade"},{href:"/app/account",label:"Perfil"}]},
 {id:"manager",label:"Manager",items:[{href:"/app",label:"Workspace"},{href:"/app/fleet",label:"Frota"},{href:"/app/customers",label:"Clientes"},{href:"/app/reservations",label:"Reservas"},{href:"/app/contracts",label:"Contratos"},{href:"/app/payments",label:"Financeiro"},{href:"/app/accounting",label:"Contabilidade"},{href:"/app/expenses",label:"Despesas"},{href:"/app/reports/profitability",label:"Rentabilidade"},{href:"/app/account",label:"Perfil"}]},
 {id:"finance",label:"Finance",items:[{href:"/app",label:"Workspace"},{href:"/app/payments",label:"Financeiro"},{href:"/app/accounting",label:"Contabilidade"},{href:"/app/expenses",label:"Despesas"},{href:"/app/reports/profitability",label:"Rentabilidade"},{href:"/app/account",label:"Perfil"}]},
 {id:"operations",label:"Operations",items:[{href:"/app",label:"Workspace"},{href:"/app/fleet",label:"Frota"},{href:"/app/customers",label:"Clientes"},{href:"/app/reservations",label:"Reservas"},{href:"/app/account",label:"Perfil"}]},
 {id:"viewer",label:"Viewer",items:[{href:"/app",label:"Workspace"},{href:"/app/account",label:"Perfil"}]},
 {id:"global-admin",label:"Global admin",items:[{href:"/app",label:"Workspace"},{href:"/app/admin",label:"Administração"},{href:"/app/account",label:"Perfil"}]},
] satisfies {id:string;label:string;items:WorkspaceNavigationItem[]}[];

export function E2ENavigationHarness({roleFilter}:{roleFilter?:string}) {
 const visibleRoles=roleFilter ? roles.filter(role=>role.id===roleFilter) : roles;
 return <main className="workspace-home" data-testid="e2e-navigation">
  <div className="workspace-intro"><span className="auth-eyebrow">RENTFLOW · TESTE DE NAVEGAÇÃO</span><h1>Menus por perfil</h1><p>Ambiente isolado para validar a navegação responsiva e permissões de acesso.</p></div>
  <div className="workspace-grid">{visibleRoles.map(role=><section className="workspace-card" data-testid={`role-${role.id}`} key={role.id}><span className="workspace-card-kicker">PERFIL</span><h2>{role.label}</h2><WorkspaceNavigation items={role.items}/></section>)}</div>
 </main>;
}
