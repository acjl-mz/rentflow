import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8"); import {getBusinessPermissions} from "../lib/core/business-permissions.ts";
test("operational roles can create and manage fleet, customers, reservations and extension requests",()=>{for(const role of ["owner","admin","manager","operations"]){const p=getBusinessPermissions(role);assert.equal(p.canManageFleet,true);assert.equal(p.canManageCustomers,true);assert.equal(p.canManageReservations,true);assert.equal(p.canRequestExtensions,true)}});
test("destructive and decision permissions follow role boundaries",()=>{const p=getBusinessPermissions("operations");assert.equal(p.canDeleteFleet,false);assert.equal(p.canDeleteCustomers,false);assert.equal(p.canDecideExtensions,false);assert.equal(p.canDeleteVehicleDocuments,false);assert.equal(getBusinessPermissions("manager").canDecideExtensions,true);assert.equal(getBusinessPermissions("admin").canDeleteVehicleDocuments,true)});
test("payment management is limited to owner, admin, manager and finance",()=>{for(const role of ["owner","admin","manager","finance"])assert.equal(getBusinessPermissions(role).canManagePayments,true);for(const role of ["operations","viewer","unknown"])assert.equal(getBusinessPermissions(role).canManagePayments,false)});
test("finance role has payment access without operational or contract administration",()=>{const p=getBusinessPermissions("finance");assert.equal(p.canManagePayments,true);assert.equal(p.canManageContracts,false);assert.equal(p.canManageFleet,false);assert.equal(p.canManageReservations,false)});


test("navigation exposes business modules according to the shared role permission matrix", () => {
  const layout = read("../app/app/layout.tsx");
  const component = read("../components/workspace/workspace-navigation.tsx");
  const navigation = read("../lib/core/workspace-navigation.ts");
  const styles = read("../app/globals.css");
  assert.match(layout,/getWorkspaceNavigationItems/);
  assert.match(layout,/WorkspaceNavigation/);
  assert.match(component,/aria-expanded=\{open\}/);
  assert.match(component,/aria-controls="rentflow-primary-navigation"/);
  assert.ok(styles.includes("@media(max-width:1020px)"));
  for (const permission of ["canManageFleet","canManageCustomers","canManageReservations","canManageContracts","canManagePayments"]) assert.ok(navigation.includes(permission));
  assert.ok(navigation.includes('isGlobalAdmin ? [{ href: "/app/admin"'));
  assert.deepEqual(["owner","admin","manager","operations"].map(role=>getBusinessPermissions(role).canManageFleet),[true,true,true,true]);
  assert.deepEqual(["owner","admin","manager","finance"].map(role=>getBusinessPermissions(role).canManagePayments),[true,true,true,true]);
  assert.equal(getBusinessPermissions("operations").canManagePayments,false);
  assert.equal(getBusinessPermissions("viewer").canManagePayments,false);
  assert.equal(getBusinessPermissions("finance").canManageFleet,false);
});


test("M2 fleet interface uses business-readable vehicle states and portfolio summary",()=>{
 const vehicle=read("../components/workspace/vehicle-manager.tsx");
 const styles=read("../app/globals.css");
 assert.ok(vehicle.includes("vehicleStatusLabels"),"fleet status codes must be translated");
 assert.ok(vehicle.includes("vehicle-summary-grid"),"fleet should show operational status totals");
 assert.ok(vehicle.includes("Adicione a primeira viatura"),"empty fleet state should guide onboarding");
 assert.ok(styles.includes(".vehicle-summary-grid"),"fleet summary should use shared responsive styling");
});


test("M2 reservation and customer interfaces expose actionable empty, search and localized status states",()=>{
 const reservations=read("../components/workspace/reservation-manager.tsx");
 const customers=read("../components/workspace/customer-manager.tsx");
 const styles=read("../app/globals.css");
 assert.ok(reservations.includes("Estado em actualização"),"unknown reservation states must not leak raw codes");
 assert.ok(reservations.includes("reservation-status-summary"),"reservation list should summarize operational workload");
 assert.ok(reservations.includes("Altere o estado, a viatura ou a pesquisa"),"empty filtered result should guide the operator");
 assert.ok(customers.includes("Pesquisar cliente"),"customer list should support search");
 assert.ok(customers.includes("A carregar carteira de clientes"),"customer list should distinguish loading from empty");
 assert.ok(customers.includes("Registe clientes para os associar"),"customer empty state should guide the business workflow");
 assert.ok(styles.includes(".customer-search") && styles.includes(".reservation-status-summary"),"responsive business styling should cover M2 list improvements");
});


test("M2 business settings and member mutations go through server-validated RPCs", () => {
  const settingsRoute = read("../app/api/core/business-settings/route.ts");
  const memberRoute = read("../app/api/core/business-members/route.ts");
  const settingsComponent = read("../components/workspace/business-settings.tsx");
  assert.match(settingsRoute, /supabase\.rpc\("update_business_settings"/);
  assert.match(settingsRoute, /\["owner", "admin"\]/);
  assert.match(memberRoute, /supabase\.rpc\("manage_business_member"/);
  assert.match(memberRoute, /\["owner", "admin"\]/);
  assert.match(settingsComponent, /method: "PATCH"/);
});

test("M2 vehicle status reservation guard conflicts are returned as HTTP 409", () => {
  const vehicleRoute = read("../app/api/core/vehicles/route.ts");
  assert.match(vehicleRoute, /updateError\.code === "23P01"/);
  assert.match(vehicleRoute, /updateError\.code === "23514"/);
  assert.match(vehicleRoute, /status: updateError\.code === "23505" \|\| updateError\.code === "23514" \|\| updateError\.code === "23P01" \? 409 : 400/);
});

test("M2 partial business settings updates preserve omitted fields", () => {
  const route = read("../app/api/core/business-settings/route.ts");
  assert.match(route, /p_name: merged\.name/);
  assert.match(route, /p_business_type: merged\.business_type/);
  assert.match(route, /p_currency_code: merged\.currency_code/);
  assert.match(route, /patch\.legal_name === null[\s\S]*current\.legal_name/);
});
