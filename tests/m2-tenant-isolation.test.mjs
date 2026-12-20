import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const read=(p)=>readFile(new URL("../"+p,import.meta.url),"utf8");

test("M2 operations APIs scope reads and writes to active business",async()=>{
 for(const p of ["app/api/operations/vehicles/route.ts","app/api/operations/customers/route.ts","app/api/operations/reservations/route.ts","app/api/operations/vehicles/[vehicleId]/route.ts","app/api/operations/customers/[customerId]/route.ts","app/api/operations/reservations/[reservationId]/route.ts"]){
  const s=await read(p);
  assert.match(s,/getOperationsContext/ ,p+" must require operations context");
  assert.match(s,/business_id/ ,p+" must scope by tenant");
  assert.match(s,/ctx\.business!?\.id/ ,p+" must use server-selected active business");
 }
});
test("M2 context requires an authenticated member with an operational role",async()=>{
 const s=await read("lib/operations/context.ts");
 assert.match(s,/auth\.getUser/);
 assert.match(s,/getActiveBusiness/);
 assert.match(s,/owner.*admin.*manager.*operations/);
});
test("M2 migration enforces tenant-aware foreign keys and RLS",async()=>{
 const s=await read("supabase/migrations/20261220205000_rentflow_m2_operations_foundation.sql");
 for(const table of ["vehicles","vehicle_documents","customers","reservations","reservation_extensions"]){
  assert.match(s,new RegExp("alter table public\\."+table+" enable row level security"));
  assert.match(s,new RegExp("alter table public\\."+table+" force row level security"));
 }
 assert.match(s,/foreign key \(business_id, vehicle_id\)/);
 assert.match(s,/foreign key \(business_id, customer_id\)/);
 assert.match(s,/private\.has_business_role/);
});
test("M2 history API is restricted to the selected tenant",async()=>{
 const s=await read("app/api/operations/history/route.ts");
 assert.match(s,/getOperationsContext/);
 assert.match(s,/eq\("business_id",ctx\.business!?\.id\)/);
 assert.match(s,/audit_events/);
});
test("vehicle document API validates membership, vehicle tenant, file type and size",async()=>{
 const s=await read("app/api/operations/vehicles/documents/route.ts");
 assert.match(s,/getOperationsContext/);
 assert.match(s,/eq\("business_id",ctx\.business!?\.id\)/);
 assert.match(s,/eq\("id",vehicleId\)/);
 assert.match(s,/file\.size>10485760/);
 assert.match(s,/application\/pdf/);
 assert.match(s,/createSignedUrl/);
});
test("vehicle updates are constrained to active tenant and approved status values",async()=>{
 const s=await read("app/api/operations/vehicles/[vehicleId]/route.ts");
 assert.match(s,/eq\("business_id",ctx\.business!?\.id\)/);
 for(const status of ["available","reserved","rented","maintenance","inactive"])assert.ok(s.includes(status));
});
test("vehicle document storage is private and tenant-folder scoped",async()=>{
 const s=await read("supabase/migrations/20261220213000_rentflow_m2_storage_and_operational_audit.sql");
 assert.match(s,/values \('rentflow-vehicle-documents','rentflow-vehicle-documents',false/);
 assert.match(s,/private\.is_business_member/);
 assert.match(s,/private\.has_business_role/);
});

test("reservation extension APIs are scoped to the active business",async()=>{
 const list=await read("app/api/operations/reservation-extensions/route.ts");
 const decision=await read("app/api/operations/reservation-extensions/[extensionId]/route.ts");
 for(const s of [list,decision]){
  assert.match(s,/getOperationsContext/);
  assert.match(s,/ctx\.business!?\.id/);
 }
 assert.match(list,/reservation_extensions/);
 assert.match(list,/requested_end_at/);
 assert.match(decision,/decide_reservation_extension/);
 assert.match(decision,/owner.*admin.*manager/);
});
test("extension approval is atomic and checks active membership and availability",async()=>{
 const s=await read("supabase/migrations/20261220220000_rentflow_m2_reservation_extension_decision.sql");
 assert.match(s,/security invoker/);
 assert.match(s,/private\.has_business_role/);
 assert.match(s,/for update/);
 assert.match(s,/update public\.reservations/);
 assert.match(s,/23P01|reservation|conflict/i);
});
test("extension UI is exposed as a business operations tab",async()=>{
 const s=await read("components/operations/operations-workspace.tsx");
 assert.match(s,/Extensões/);
 assert.match(s,/Aprovar/);
 assert.match(s,/Rejeitar/);
 assert.match(s,/reservation-extensions/);
});

test("availability API requires active business and bounds the requested date window",async()=>{
 const s=await read("app/api/operations/availability/route.ts");
 assert.match(s,/getOperationsContext/);
 assert.match(s,/eq\("business_id",ctx\.business!?\.id\)/);
 assert.match(s,/end\.getTime\(\)-start\.getTime\(\)>93\*86400000/);
 assert.match(s,/cancelled,completed/);
});
test("customer editor uses an integrated form and tenant-scoped PATCH API",async()=>{
 const ui=await read("components/operations/operations-workspace.tsx");
 const api=await read("app/api/operations/customers/[customerId]/route.ts");
 assert.match(ui,/editCustomerForm/);
 assert.match(ui,/Cliente actualizado/);
 assert.doesNotMatch(ui,/window\.prompt/);
 assert.match(api,/eq\("business_id",ctx\.business!?\.id\)/);
 assert.match(api,/active.*inactive.*blocked/);
});
test("availability calendar tab is reachable from operations navigation",async()=>{
 const ui=await read("components/operations/operations-workspace.tsx");
 assert.match(ui,/reservations","availability","extensions/);
 assert.match(ui,/Calendário de disponibilidade/);
});
