export function getBusinessPermissions(role: string) {
 const operations=["owner","admin","manager","operations"].includes(role);
 const managers=["owner","admin","manager"].includes(role);
 const admins=["owner","admin"].includes(role);
 return {canManageContracts:managers,canManageFleet:operations,canDeleteFleet:managers,canManageCustomers:operations,canDeleteCustomers:managers,canManageReservations:operations,canRequestExtensions:operations,canDecideExtensions:managers,canUploadVehicleDocuments:operations,canDeleteVehicleDocuments:admins,canManagePayments:managers||role==="finance",canManageDistribution:admins||role==="finance"};
}