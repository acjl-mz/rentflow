import { getBusinessPermissions } from "./business-permissions";

export type WorkspaceNavigationItem = { href: string; label: string };

export function getWorkspaceNavigationItems(role: string | null, isGlobalAdmin: boolean): WorkspaceNavigationItem[] {
  const permissions = role ? getBusinessPermissions(role) : null;

  return [
    { href: "/app", label: "Workspace" },
    ...(permissions ? [{ href: "/app/business", label: "Perfil empresarial" }] : []),
    ...(permissions && ["owner", "admin"].includes(role ?? "") ? [{ href: "/app/team", label: "Equipa e permissões" }] : []),
    ...(permissions?.canManageFleet ? [{ href: "/app/fleet", label: "Frota" }] : []),
    ...(permissions?.canManageCustomers ? [{ href: "/app/customers", label: "Clientes" }] : []),
    ...(permissions?.canManageReservations ? [{ href: "/app/reservations", label: "Reservas" }] : []),
    ...(permissions?.canManageContracts ? [{ href: "/app/contracts", label: "Contratos" }] : []),
    ...(permissions?.canManagePayments
      ? [
          { href: "/app/payments", label: "Financeiro" },
          { href: "/app/accounting", label: "Contabilidade" },
        ]
      : []),
    ...(permissions?.canViewFinancials
      ? [
          { href: "/app/expenses", label: "Despesas" },
          { href: "/app/reports/profitability", label: "Rentabilidade" },
        ]
      : []),
    ...(isGlobalAdmin ? [{ href: "/app/admin", label: "Administração" }] : []),
    { href: "/app/account", label: "Perfil" },
  ];
}
