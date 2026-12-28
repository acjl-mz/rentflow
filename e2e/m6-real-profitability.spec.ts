import {expect,test} from "@playwright/test";
import {createClient} from "@supabase/supabase-js";

test("M6 profitability API aggregates persisted reservations and expenses for the selected period",async()=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const publishableKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 const serviceKey=process.env.NEXT_PRIVATE_SUPABASE_KEY;
 expect(url,"local Supabase URL").toBeTruthy();
 expect(publishableKey,"local Supabase publishable key").toBeTruthy();
 expect(serviceKey,"local Supabase service role key").toBeTruthy();
 const admin=createClient(url!,serviceKey!,{auth:{autoRefreshToken:false,persistSession:false}});
 const email="rentflow-m6-real-"+crypto.randomUUID()+"@example.test";
 const password=crypto.randomUUID()+"Aa1!";
 let businessId:string|undefined;
 try{
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:"RentFlow M6 Real E2E"}});
  expect(created.error).toBeNull();
  const createdUser=created.data.user;
  if(!createdUser) throw new Error("Supabase Auth did not return the created test user.");
  const client=createClient(url!,publishableKey!,{auth:{autoRefreshToken:false,persistSession:false}});
  const signed=await client.auth.signInWithPassword({email,password});
  expect(signed.error).toBeNull();
  const accessToken=signed.data.session?.access_token;
  expect(accessToken).toBeTruthy();

  const business=await client.rpc("create_business",{p_name:"M6 E2E "+crypto.randomUUID().slice(0,8),p_business_type:"rental_operator"});
  expect(business.error).toBeNull();
  businessId=business.data as string;
  const vehicle=await client.from("vehicles").insert({business_id:businessId,registration_number:"M6-"+crypto.randomUUID().slice(0,8),make:"Toyota",model:"Corolla",daily_rate:6000,status:"available"}).select("id").single();
  expect(vehicle.error).toBeNull();
  if(!vehicle.data) throw new Error("Supabase did not return the created test vehicle.");

  const reservation=await client.rpc("create_reservation",{p_business_id:businessId!,p_vehicle_id:vehicle.data.id,p_customer_id:null,p_start_at:"2026-12-19T10:00:00.000Z",p_end_at:"2026-12-20T10:00:00.000Z",p_notes:"M6 real persistence E2E"});
  expect(reservation.error).toBeNull();
  const confirmed=await client.from("reservations").update({status:"confirmed"}).eq("id",reservation.data);
  expect(confirmed.error).toBeNull();
  const completed=await client.from("reservations").update({status:"completed"}).eq("id",reservation.data);
  expect(completed.error).toBeNull();

  const headers={"Authorization":"Bearer "+accessToken,"x-rentflow-business-id":businessId!,"Content-Type":"application/json"};
  const expense=await fetch("http://127.0.0.1:3000/api/core/expenses",{method:"POST",headers,body:JSON.stringify({vehicle_id:vehicle.data.id,category:"fuel",description:"Combustível M6 E2E persistido",amount:1500,expense_date:"2026-12-20",reference:"M6-REAL-E2E"})});
  expect(expense.status).toBe(201);
  const expenseBody=await expense.json() as {expense_id?:string};
  expect(expenseBody.expense_id).toBeTruthy();

  const reportResponse=await fetch("http://127.0.0.1:3000/api/core/reports/profitability?from=2026-12-01&to=2026-12-28",{headers});
  expect(reportResponse.status).toBe(200);
  const report=await reportResponse.json() as {period:{from:string;to:string};summary:{completed_rentals:number;revenue:number;expenses:number;operating_result:number};by_vehicle:Array<{vehicle_id:string;revenue:number;expenses:number;operating_result:number}>};
  expect(report.period).toEqual({from:"2026-12-01",to:"2026-12-28"});
  expect(report.summary).toEqual({completed_rentals:1,revenue:6000,expenses:1500,operating_result:4500});
  expect(report.by_vehicle).toContainEqual(expect.objectContaining({vehicle_id:vehicle.data.id,revenue:6000,expenses:1500,operating_result:4500}));
  const narrower=await fetch("http://127.0.0.1:3000/api/core/reports/profitability?from=2026-12-21&to=2026-12-28",{headers});
  expect(narrower.status).toBe(200);
  const narrowerReport=await narrower.json() as {period:{from:string;to:string};summary:{completed_rentals:number;revenue:number;expenses:number;operating_result:number}};
  expect(narrowerReport.period).toEqual({from:"2026-12-21",to:"2026-12-28"});
  expect(narrowerReport.summary).toEqual({completed_rentals:0,revenue:0,expenses:0,operating_result:0});
  const impossibleDate=await fetch("http://127.0.0.1:3000/api/core/reports/profitability?from=2026-02-31&to=2026-03-01",{headers});
  expect(impossibleDate.status).toBe(422);
 }finally{
  // This test runs only against a disposable local Supabase instance in CI.
  // Keep audit-linked fixtures intact; the workflow destroys the entire stack.
 }
});
