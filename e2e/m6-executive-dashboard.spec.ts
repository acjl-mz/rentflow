import {expect,test} from "@playwright/test";
const payload={
 period:{from:"2026-12-01",to:"2026-12-31"},currency_code:"MZN",
 summary:{contracted_revenue:12000,confirmed_charges:8000,settled_revenue:6400,outstanding_amount:2000,expenses:3000,estimated_operating_result:9000},
 fleet:{period_days:31,vehicles:2,average_utilization_rate:42.5,inactive_vehicle_count:1},
 by_vehicle:[
  {vehicle_id:"v1",registration_number:"MZ-01",make:"Toyota",model:"Corolla",status:"available",completed_rentals:2,contracted_revenue:9000,expenses:2500,operating_result:6500,reserved_days:18,period_days:31,utilization_rate:58.1,inactive_days:13},
  {vehicle_id:"v2",registration_number:"MZ-02",make:"Honda",model:"Fit",status:"available",completed_rentals:1,contracted_revenue:3000,expenses:500,operating_result:2500,reserved_days:8,period_days:31,utilization_rate:25.8,inactive_days:23}
 ],
 expenses_by_category:[{category:"fuel",total:2500},{category:"maintenance",total:500}],
 semantics:{},limitations:[]
};
test("M6 executive dashboard presents financial and fleet KPIs with responsive, period-aware controls",async({page})=>{
 const requests:{from:string|null;to:string|null}[]=[];
 await page.route("**/api/core/reports/financial-performance**",route=>{
  const url=new URL(route.request().url());
  requests.push({from:url.searchParams.get("from"),to:url.searchParams.get("to")});
  return route.fulfill({json:payload});
 });
 await page.goto("/e2e-m6-executive-dashboard");
 await expect(page.getByRole("heading",{name:"Painel executivo"})).toBeVisible();
 await expect(page.getByText("Receita contratada").first()).toBeVisible();
 await expect(page.getByText("Pagamentos confirmados").first()).toBeVisible();
 await expect(page.getByText("Saldo global em aberto").first()).toBeVisible();
 await expect(page.getByText("42.5%").first()).toBeVisible();
 await expect(page.getByText("Maior categoria").first()).toBeVisible();
 await page.getByLabel("Início do período").fill("2026-12-01");
 await page.getByLabel("Fim do período").fill("2026-12-31");
 await page.getByRole("button",{name:"Actualizar painel"}).click();
 await expect.poll(()=>requests).toContainEqual({from:"2026-12-01",to:"2026-12-31"});
 await expect(page.getByText("Existem cobranças com saldo em aberto")).toBeVisible();
 await page.screenshot({path:"test-results/m6-executive-dashboard-desktop.png",fullPage:true});
 await page.setViewportSize({width:390,height:844});
 await page.reload();
 await expect(page.getByRole("heading",{name:"Painel executivo"})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
 await page.screenshot({path:"test-results/m6-executive-dashboard-mobile.png",fullPage:true});
});
