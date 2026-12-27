import { expect,test } from "@playwright/test";

const beneficiaryId="11111111-1111-4111-8111-111111111111";
const settlementId="22222222-2222-4222-8222-222222222222";
const paymentId="33333333-3333-4333-8333-333333333333";
const workspace={
 beneficiaries:[{id:beneficiaryId,beneficiary_type:"lessor",verification_status:"pending",verification_note:"Confirmar dados bancários"}],
 settlements:[{id:settlementId,amount:600,currency_code:"MZN",status:"calculated",execution_mode:"sandbox",beneficiary_type:"lessor",attempt_count:0,created_at:"2026-12-25T10:00:00.000Z",attempts:[] as Array<{id:string;attempt_number:number;status:string;failure_code:string|null;started_at:string}>,reconciliations:[],reversals:[]}],
 ledger:[{id:"44444444-4444-4444-8444-444444444444",recorded_at:"2026-12-25T10:00:00.000Z",account_code:"direct_receipt_control",entry_side:"debit",amount:600,currency_code:"MZN",source_type:"payment_distribution"}],
 confirmed_unposted:[{payment_id:paymentId,amount:1000,currency_code:"MZN",confirmed_at:"2026-12-25T10:00:00.000Z",charge_id:"55555555-5555-4555-8555-555555555555"}],
 balances:{calculated:600,processing:0,settled:0,failed:0,reversed:0}
};

test("M5 accounting workspace renders its financial sections, role actions and responsive layouts",async({page})=>{
 test.setTimeout(90000);
 const calls:string[]=[];
 await page.route("**/api/core/accounting",async route=>route.fulfill({json:workspace}));
 await page.route("**/api/core/payments/**/ledger",async route=>{calls.push("ledger");return route.fulfill({json:{entries_posted:4}})});
 await page.route("**/api/core/accounting/beneficiaries/**",async route=>{calls.push("beneficiary:"+route.request().method());return route.fulfill({json:{beneficiary_id:beneficiaryId}})});
 await page.route("**/api/core/accounting/settlements/**",async route=>{
  const path=new URL(route.request().url()).pathname;calls.push(path);
  if(path.endsWith("/simulate")){
   workspace.settlements[0].status="settled";
   workspace.settlements[0].attempt_count=1;
   workspace.settlements[0].attempts=[{id:"66666666-6666-4666-8666-666666666666",attempt_number:1,status:"succeeded",failure_code:null,started_at:"2026-12-25T10:01:00.000Z"}];
  }
  return route.fulfill({json:{status:"ok"}});
 });
 await page.goto("/e2e-m5-accounting");
 await page.addStyleTag({content:"nextjs-portal{display:none!important}"});
 await expect(page.getByRole("heading",{name:"Contabilidade e liquidações"})).toBeVisible();
 await expect(page.getByText("Recebimentos confirmados")).toBeVisible();
 await expect(page.getByText("Confirmar dados bancários")).toBeVisible();
 await page.getByRole("button",{name:"Verificar"}).click();
 await expect.poll(()=>calls).toContain("beneficiary:PATCH");
 await page.screenshot({path:"test-results/m5-accounting-desktop.png",fullPage:true});
 await page.getByRole("button",{name:/Lançar no ledger/}).click();
 await expect.poll(()=>calls).toContain("ledger");
 await page.getByRole("tab",{name:/Liquidações/}).click();
 await expect(page.locator(".accounting-settlement")).toContainText(/600,00/);
 await expect(page.getByRole("button",{name:"Simular sucesso"})).toBeVisible();
 await page.getByRole("button",{name:"Simular sucesso"}).click();
 await expect(page.getByText("Sucesso simulado")).toBeVisible();
 await page.getByRole("tab",{name:/Livro de movimentos/}).click();
 await expect(page.getByRole("heading",{name:"Livro contabilístico"})).toBeVisible();
 await page.getByPlaceholder("Conta, movimento ou origem…").fill("direct_receipt_control");
 await expect(page.getByText("direct_receipt_control")).toBeVisible();
 await page.setViewportSize({width:390,height:844});
 await page.goto("/e2e-m5-accounting");
 await page.addStyleTag({content:"nextjs-portal{display:none!important}"});
 await expect(page.getByRole("heading",{name:"Contabilidade e liquidações"})).toBeVisible();
 await expect(page.locator(".accounting-metrics")).toHaveCSS("grid-template-columns",/\d+px\s+\d+px/);
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
 await page.screenshot({path:"test-results/m5-accounting-mobile.png",fullPage:true});
 await page.getByRole("tab",{name:/Liquidações/}).click();
 await expect(page.locator(".accounting-settlement-actions")).toBeVisible();
 expect(calls).toContain("ledger");
});
