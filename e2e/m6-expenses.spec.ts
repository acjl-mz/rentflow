import {expect,test} from "@playwright/test";

const expenses=[{id:"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",vehicle_id:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",category:"fuel",description:"Abastecimento de teste",amount:2500,currency_code:"MZN",expense_date:"2026-12-20",reference:"E2E-001",vehicles:{registration_number:"ABC-123-MC",make:"Toyota",model:"Corolla"}}];
const baseReport={currency_code:"MZN",summary:{completed_rentals:2,revenue:12000,expenses:2500,operating_result:9500},by_vehicle:[{vehicle_id:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",registration_number:"ABC-123-MC",make:"Toyota",model:"Corolla",completed_rentals:2,revenue:12000,expenses:2500,operating_result:9500}],expenses_by_category:[{category:"fuel",total:2500}],limitations:["Receita baseada em alugueres concluídos."]};

test("M6 expense creation and profitability report use the exact selected period responsively",async({page})=>{
 const calls:string[]=[];
 const reportRequests:{from:string|null;to:string|null}[]=[];
 await page.route("**/api/core/vehicles",route=>route.fulfill({json:{vehicles:[{id:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",registration_number:"ABC-123-MC",make:"Toyota",model:"Corolla"}]}}));
 await page.route("**/api/core/expenses**",async route=>{
  calls.push(route.request().method());
  if(route.request().method()==="POST"){
   const body=route.request().postDataJSON();
   expect(body).toMatchObject({category:"fuel",description:"Abastecimento de teste",amount:2500,vehicle_id:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"});
   expenses.unshift({...body,id:"ffffffff-ffff-4fff-8fff-ffffffffffff",currency_code:"MZN",vehicles:{registration_number:"ABC-123-MC",make:"Toyota",model:"Corolla"}});
   return route.fulfill({status:201,json:{expense_id:"ffffffff-ffff-4fff-8fff-ffffffffffff"}});
  }
  const pageTotal=expenses.reduce((s,e)=>s+e.amount,0);
  return route.fulfill({json:{expenses,summary:{count:expenses.length,page_count:expenses.length,page_total:pageTotal,currency_code:"MZN",by_category:[{category:"fuel",total:pageTotal}]},pagination:{limit:100,offset:0,total:expenses.length,has_more:false}}});
 });
 await page.route("**/api/core/reports/profitability**",route=>{
  const url=new URL(route.request().url());
  const from=url.searchParams.get("from"),to=url.searchParams.get("to");
  reportRequests.push({from,to});
  return route.fulfill({json:{...baseReport,period:{from,to}}});
 });
 await page.goto("/e2e-m6-finance");
 await page.addStyleTag({content:"nextjs-portal{display:none!important}"});
 await expect(page.getByRole("heading",{name:"Despesas",exact:true})).toBeVisible();
 await page.locator("form").getByLabel("Categoria").selectOption("fuel");
 await page.getByLabel("Viatura (opcional)").selectOption("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
 await page.getByLabel("Descrição").fill("Abastecimento de teste");
 await page.getByLabel("Valor (MZN)").fill("2500");
 await page.getByLabel("Referência (opcional)").fill("E2E-001");
 await page.getByRole("button",{name:"Registar despesa"}).click();
 await expect(page.getByText("Abastecimento de teste").first()).toBeVisible();
 await expect.poll(()=>calls).toContain("POST");

 const report=page.getByRole("main").filter({hasText:"RENTFLOW BUSINESS · BUSINESS"});
 await report.getByLabel("De",{exact:true}).fill("2026-12-01");
 await report.getByLabel("Até",{exact:true}).fill("2026-12-28");
 await report.getByRole("button",{name:"Actualizar relatório"}).click();
 await expect(page.getByText("Período analisado: 2026-12-01 a 2026-12-28")).toBeVisible();
 await expect.poll(()=>reportRequests).toContainEqual({from:"2026-12-01",to:"2026-12-28"});
 await expect(page.getByRole("heading",{name:"Rentabilidade por viatura"}).first()).toBeVisible();
 await expect(page.getByText(/9\s?500/).first()).toBeVisible();
 await expect(page.getByText("ABC-123-MC").last()).toBeVisible();
 await page.screenshot({path:"test-results/m6-finance-desktop.png",fullPage:true});

 await page.setViewportSize({width:390,height:844});
 await page.reload();
 await expect(page.getByRole("heading",{name:"Despesas",exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
 await page.screenshot({path:"test-results/m6-finance-mobile.png",fullPage:true});
});
