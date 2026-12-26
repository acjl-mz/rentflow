import test from "node:test";
import assert from "node:assert/strict";
import { getBusinessPermissions } from "../lib/core/business-permissions.ts";
import { readFileSync } from "node:fs";
const navigation = readFileSync(new URL("../lib/core/workspace-navigation.ts", import.meta.url), "utf8");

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
 assert.ok(navigation.includes("canViewFinancials"));
 assert.ok(navigation.includes('{ href: "/app/expenses", label: "Despesas" }'));
 assert.ok(navigation.includes('{ href: "/app/reports/profitability", label: "Rentabilidade" }'));
 assert.ok(navigation.includes('isGlobalAdmin ? [{ href: "/app/admin", label: "Administração" }'));
 assert.ok(navigation.includes("canManagePayments"));
});
