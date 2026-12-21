import {expect,test} from "@playwright/test";
type VehicleMock={id:string;registration_number:string;make:string;model:string;[key:string]:unknown};
type CustomerMock={id:string;full_name:string;[key:string]:unknown};
type ReservationMock={id:string;status:string;[key:string]:unknown};
test("fleet, customer and reservation workflows are operable through the UI",async({page})=>{
 const state:{vehicles:VehicleMock[];customers:CustomerMock[];reservations:ReservationMock[]}={vehicles:[],customers:[],reservations:[]};
 const vehicleId="8c8b1c42-2e68-4f62-9a80-8d48cfa4a001";
 const customerId="8c8b1c42-2e68-4f62-9a80-8d48cfa4a002";
 const reservationId="8c8b1c42-2e68-4f62-9a80-8d48cfa4a003";
 await page.route("**/api/core/**",async route=>{
  const req=route.request(),url=new URL(req.url()),method=req.method(),path=url.pathname;
  if(path.endsWith("/vehicles")){
   if(method==="GET")return route.fulfill({json:{vehicles:state.vehicles}});
   if(method==="POST"){const b=req.postDataJSON(),v={...b,id:vehicleId};state.vehicles=[v];return route.fulfill({status:201,json:{vehicle:v}});}
   if(method==="PATCH"){const b=req.postDataJSON();state.vehicles=state.vehicles.map(v=>v.id===b.id?{...v,...b}:v);return route.fulfill({json:{vehicle:state.vehicles[0]}});}
   if(method==="DELETE")return route.fulfill({status:409,json:{error:"Não é possível remover uma viatura associada a reservas."}});
  }
  if(path.endsWith("/customers")){
   if(method==="GET")return route.fulfill({json:{customers:state.customers}});
   if(method==="POST"){const b=req.postDataJSON(),c={...b,id:customerId};state.customers=[c];return route.fulfill({status:201,json:{customer:c}});}
   if(method==="PATCH"){const b=req.postDataJSON();state.customers=state.customers.map(c=>c.id===b.id?{...c,...b}:c);return route.fulfill({json:{customer:state.customers[0]}});}
  }
  if(path.endsWith("/reservations")){
   if(method==="GET")return route.fulfill({json:{reservations:state.reservations}});
   if(method==="POST"){const b=req.postDataJSON(),v=state.vehicles[0],c=state.customers[0];const r={...b,id:reservationId,status:"pending",billable_days:2,total_amount:9000,currency_code:"MZN",vehicles:{registration_number:v.registration_number,make:v.make,model:v.model},customers:{full_name:c.full_name}};state.reservations=[r];return route.fulfill({status:201,json:{reservation:r}});}
  }
  if(path.endsWith("/"+reservationId)&&method==="PATCH"){state.reservations[0].status=req.postDataJSON().status;return route.fulfill({json:{reservation:state.reservations[0]}});}
  return route.fulfill({status:404,json:{error:"Endpoint não simulado."}});
 });
 await page.goto("/e2e-workspace");
 await expect(page.getByTestId("e2e-workspace")).toBeVisible();
 await page.getByLabel("Matrícula").fill("AAB-123-MP");
 await page.getByLabel("Marca").fill("Toyota");
 await page.getByLabel("Modelo").fill("Corolla");
 await page.getByLabel("Preço diário (MZN)").fill("4500");
 await page.getByRole("button",{name:"Guardar viatura"}).click();
 await expect(page.getByText("AAB-123-MP")).toBeVisible();
 await page.getByRole("button",{name:"Clientes"}).click();
 await page.getByLabel("Nome completo").fill("Cliente E2E");
 await page.getByRole("button",{name:"Guardar cliente"}).click();
 await expect(page.getByText("Cliente E2E")).toBeVisible();
 await page.getByRole("button",{name:"Reservas"}).click();
 await page.getByLabel("Viatura").selectOption(vehicleId);
 await page.getByLabel("Cliente").selectOption(customerId);
 await page.getByLabel("Início").fill("2026-12-22T09:00");
 await page.getByLabel("Fim").fill("2026-12-24T09:00");
 await page.getByRole("button",{name:"Criar reserva"}).click();
 await expect(page.getByText("pending")).toBeVisible();
 await page.getByRole("button",{name:"Confirmar"}).click();
 await expect(page.getByText("confirmed")).toBeVisible();
 await page.getByLabel(/2026-12-22, 1 reserva/).click();
 await expect(page.getByText("Reservas de 2026-12-22")).toBeVisible();
 await page.getByRole("button",{name:"Frota"}).click();
 page.once("dialog",d=>d.accept());
 await page.getByRole("button",{name:"Remover"}).click();
 await expect(page.locator("p.workspace-error[role=\"alert\"]")).toHaveText("Não é possível remover uma viatura associada a reservas.");
});