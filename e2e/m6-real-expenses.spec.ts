import {expect,test} from "@playwright/test";
import {createClient} from "@supabase/supabase-js";

test("M6 persisted expense lifecycle is tenant-scoped, validated and audited",async()=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,publishableKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,serviceKey=process.env.NEXT_PRIVATE_SUPABASE_KEY;
 expect(url).toBeTruthy();expect(publishableKey).toBeTruthy();expect(serviceKey).toBeTruthy();
 const admin=createClient(url!,serviceKey!,{auth:{autoRefreshToken:false,persistSession:false}});
 const email="rentflow-m6-expenses-"+crypto.randomUUID()+"@example.test",password=crypto.randomUUID()+"Aa1!";
 let businessId:string|undefined;
 try{
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:"RentFlow M6 Expense E2E"}});
  expect(created.error).toBeNull();const user=created.data.user;if(!user)throw new Error("Supabase Auth did not create the test user.");
  const client=createClient(url!,publishableKey!,{auth:{autoRefreshToken:false,persistSession:false}});
  const signed=await client.auth.signInWithPassword({email,password});expect(signed.error).toBeNull();
  const token=signed.data.session?.access_token;expect(token).toBeTruthy();
  const business=await client.rpc("create_business",{p_name:"M6 Expense "+crypto.randomUUID().slice(0,8),p_business_type:"rental_operator"});
  expect(business.error).toBeNull();businessId=business.data as string;
  const vehicle=await client.from("vehicles").insert({business_id:businessId,registration_number:"M6-"+crypto.randomUUID().slice(0,8),make:"Toyota",model:"Corolla",daily_rate:6000,status:"available"}).select("id").single();
  expect(vehicle.error).toBeNull();if(!vehicle.data)throw new Error("Vehicle fixture not created.");
  const headers={"Authorization":"Bearer "+token,"x-rentflow-business-id":businessId!,"Content-Type":"application/json"};
  const invalid=await fetch("http://127.0.0.1:3000/api/core/expenses",{method:"POST",headers,body:JSON.stringify({vehicle_id:vehicle.data.id,category:"fuel",description:"Invalid date",amount:12.345,expense_date:"2026-02-31"})});
  expect(invalid.status).toBe(422);
  const createdExpense=await fetch("http://127.0.0.1:3000/api/core/expenses",{method:"POST",headers,body:JSON.stringify({vehicle_id:vehicle.data.id,category:"fuel",description:"Fuel initial",amount:1200.50,expense_date:"2026-12-20",reference:"M6-CRUD-001"})});
  expect(createdExpense.status).toBe(201);const payload=await createdExpense.json() as {expense_id:string};expect(payload.expense_id).toBeTruthy();
  const list=await fetch("http://127.0.0.1:3000/api/core/expenses?from=2026-12-01&to=2026-12-31&category=fuel&vehicle_id="+vehicle.data.id+"&q=initial",{headers});
  expect(list.status).toBe(200);const listed=await list.json() as {expenses:Array<{id:string;amount:number}>;pagination:{total:number}};
  expect(listed.pagination.total).toBe(1);expect(listed.expenses[0]).toMatchObject({id:payload.expense_id,amount:1200.5});
  const updated=await fetch("http://127.0.0.1:3000/api/core/expenses/"+payload.expense_id,{method:"PUT",headers,body:JSON.stringify({vehicle_id:vehicle.data.id,category:"maintenance",description:"Workshop service updated",amount:2400,expense_date:"2026-12-21",reference:"M6-CRUD-002"})});
  expect(updated.status).toBe(200);
  const refreshed=await fetch("http://127.0.0.1:3000/api/core/expenses?category=maintenance&vehicle_id="+vehicle.data.id+"&q=updated",{headers});
  expect(refreshed.status).toBe(200);const refreshedBody=await refreshed.json() as {expenses:Array<{id:string;description:string;amount:number}>};
  expect(refreshedBody.expenses).toContainEqual(expect.objectContaining({id:payload.expense_id,description:"Workshop service updated",amount:2400}));
  const audit=await admin.from("audit_events").select("action,entity_id").eq("business_id",businessId).eq("entity_id",payload.expense_id).in("action",["expense.created","expense.updated"]);
  expect(audit.error).toBeNull();expect(audit.data?.map(x=>x.action)).toEqual(expect.arrayContaining(["expense.created","expense.updated"]));
  const deleted=await fetch("http://127.0.0.1:3000/api/core/expenses/"+payload.expense_id,{method:"DELETE",headers});
  expect(deleted.status).toBe(200);
  const absent=await fetch("http://127.0.0.1:3000/api/core/expenses?vehicle_id="+vehicle.data.id,{headers});
  expect(absent.status).toBe(200);const absentBody=await absent.json() as {expenses:Array<{id:string}>};
  expect(absentBody.expenses.some(x=>x.id===payload.expense_id)).toBe(false);
  const deleteAudit=await admin.from("audit_events").select("action").eq("business_id",businessId).eq("entity_id",payload.expense_id).eq("action","expense.deleted");
  expect(deleteAudit.error).toBeNull();expect(deleteAudit.data?.length).toBe(1);
 }finally{
  // All identities, businesses and fixtures are confined to the disposable local CI database.
 }
});
