import test from "node:test";
import assert from "node:assert/strict";
import {isValidCalendarDate,parseExpenseFilters,validateExpenseMutation} from "../lib/core/expense-validation.ts";

test("M6 expense filters validate real calendar dates, ranges and pagination",()=>{
 assert.equal(isValidCalendarDate("2026-02-28"),true);
 assert.equal(isValidCalendarDate("2026-02-31"),false);
 assert.equal(parseExpenseFilters(new URLSearchParams("from=2026-12-01&to=2026-12-31&category=fuel&limit=50&offset=100")).ok,true);
 assert.equal(parseExpenseFilters(new URLSearchParams("from=2026-12-31&to=2026-12-01")).ok,false);
 assert.equal(parseExpenseFilters(new URLSearchParams("category=unknown")).ok,false);
 assert.equal(parseExpenseFilters(new URLSearchParams("limit=201")).ok,false);
 assert.equal(parseExpenseFilters(new URLSearchParams("offset=-1")).ok,false);
});
test("M6 expense mutations reject unknown fields, invalid money and malformed references",()=>{
 const base={vehicle_id:null,category:"fuel",description:"Abastecimento",amount:125.5,expense_date:"2026-12-20",reference:"REC-001"};
 assert.equal(validateExpenseMutation(base).ok,true);
 assert.equal(validateExpenseMutation({...base,amount:0.29}).ok,true);
 assert.equal(validateExpenseMutation({...base,amount:999999999999.99}).ok,true);
 assert.equal(validateExpenseMutation({...base,amount:1000000000000}).ok,false);
 assert.equal(validateExpenseMutation({...base,amount:0}).ok,false);
 assert.equal(validateExpenseMutation({...base,amount:1.234}).ok,false);
 assert.equal(validateExpenseMutation({...base,expense_date:"2026-02-31"}).ok,false);
 assert.equal(validateExpenseMutation({...base,unexpected:"field"}).ok,false);
 assert.equal(validateExpenseMutation({...base,description:"x"}).ok,false);
 assert.equal(validateExpenseMutation({...base,reference:"x".repeat(121)}).ok,false);
});
test("M6 update requires a complete validated replacement payload",()=>{
 const base={vehicle_id:null,category:"maintenance",description:"Revisão",amount:900,expense_date:"2026-12-22",reference:null};
 assert.equal(validateExpenseMutation(base,true).ok,true);
 assert.equal(validateExpenseMutation({category:"fuel"},true).ok,false);
});
