import test from "node:test";
import assert from "node:assert/strict";
import { getBusinessPermissions } from "../lib/core/business-permissions.ts";
import { getWorkspaceNavigationItems } from "../lib/core/workspace-navigation.ts";

test("M6 expense permissions are limited to finance-capable roles",()=>{
 for(const role of ["owner","admin","manager","finance"]){
  const p=getBusinessPermissions(role);
  assert.equal(p.canViewFinancials,true,role);
  assert.equal(p.canManageExpenses,true,role);
 }
 for(const role of ["operations","viewer","unknown"]){
  const p=getBusinessPermissions(role);
  assert.equal(p.canViewFinancials,false,role);
  assert.equal(p.canManageExpenses,false,role);
 }
});

test("M6 expense navigation follows active business permissions",()=>{
 const finance=getWorkspaceNavigationItems("finance",false).map(x=>x.href);
 assert.ok(finance.includes("/app/expenses"));
 assert.ok(finance.includes("/app/payments"));
 const operations=getWorkspaceNavigationItems("operations",false).map(x=>x.href);
 assert.ok(!operations.includes("/app/expenses"));
 assert.ok(!operations.includes("/app/payments"));
 const admin=getWorkspaceNavigationItems(null,true).map(x=>x.href);
 assert.ok(admin.includes("/app/admin"));
 assert.ok(!admin.includes("/app/expenses"));
});
