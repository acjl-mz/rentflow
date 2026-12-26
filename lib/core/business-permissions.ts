export function getBusinessPermissions(role: string) {
  const operations = ["owner", "admin", "manager", "operations"].includes(role);
  const managers = ["owner", "admin", "manager"].includes(role);
  const admins = ["owner", "admin"].includes(role);
  const finance = ["owner", "admin", "manager", "finance"].includes(role);
  return {
    canManageContracts: managers,
    canManagePayments: finance,
    canManageFleet: operations,
    canDeleteFleet: managers,
    canManageCustomers: operations,
    canDeleteCustomers: managers,
    canManageReservations: operations,
    canRequestExtensions: operations,
    canDecideExtensions: managers,
    canUploadVehicleDocuments: operations,
    canDeleteVehicleDocuments: admins,
    canViewFinancials: finance,
    canManageExpenses: finance,
  };
}
