import test from "node:test";
import assert from "node:assert/strict";
import {calculateBusinessIntelligence,inclusivePeriodDays} from "../lib/core/business-intelligence.ts";
import {csvCell,csvDocument} from "../lib/core/csv-export.ts";
const vehicles=[
 {id:"v1",registration_number:"MZ-01",make:"Toyota",model:"Corolla",status:"available"},
 {id:"v2",registration_number:"MZ-02",make:"Honda",model:"Fit",status:"maintenance"},
 {id:"v3",registration_number:"MZ-03",make:"Nissan",model:"Note",status:"inactive"}
];
test("M6 inclusive date periods count both boundary dates and reject reverse ranges",()=>{
 assert.equal(inclusivePeriodDays("2026-12-01","2026-12-01"),1);
 assert.equal(inclusivePeriodDays("2026-12-01","2026-12-31"),31);
 assert.equal(inclusivePeriodDays("2026-12-31","2026-12-01"),0);
});
test("M6 BI aggregates utilisation, downtime snapshot, operating result and confirmed overdue balances",()=>{
 const report=calculateBusinessIntelligence({
  from:"2026-12-01",to:"2026-12-10",currencyCode:"MZN",vehicles,
  reservations:[
   {id:"r1",vehicle_id:"v1",status:"completed",start_at:"2026-12-02T00:00:00.000Z",end_at:"2026-12-04T00:00:00.000Z",total_amount:6000,billable_days:2},
   {id:"r2",vehicle_id:"v1",status:"cancelled",start_at:"2026-12-05T00:00:00.000Z",end_at:"2026-12-06T00:00:00.000Z",total_amount:1000,billable_days:1},
   {id:"r3",vehicle_id:"v1",status:"confirmed",start_at:"2026-12-09T00:00:00.000Z",end_at:"2026-12-11T00:00:00.000Z",total_amount:3000,billable_days:2}
  ],
  expenses:[{vehicle_id:"v1",category:"fuel",amount:1500},{vehicle_id:null,category:"insurance",amount:500}],
  overdueCharges:[{id:"c1",amount:2000},{id:"c2",amount:1000}],
  confirmedPayments:[{charge_id:"c1",amount:500},{charge_id:"c2",amount:1000}]
 });
 assert.equal(report.period.days,10);
 assert.equal(report.summary.completed_rentals,1);
 assert.equal(report.summary.revenue,6000);
 assert.equal(report.summary.expenses,2000);
 assert.equal(report.summary.operating_result,4000);
 assert.equal(report.summary.operational_vehicles,1);
 assert.equal(report.summary.maintenance_vehicles,1);
 assert.equal(report.summary.inactive_vehicles,1);
 assert.equal(report.summary.rented_days,4);
 assert.equal(report.summary.utilization_percent,40);
 assert.equal(report.summary.idle_days_estimate,6);
 assert.equal(report.summary.overdue_charges,1);
 assert.equal(report.summary.overdue_amount,1500);
});
test("M6 CSV quotes delimiters and neutralises spreadsheet formulas",()=>{
 assert.equal(csvCell('A;"B"'),'"A;""B"""');
 assert.equal(csvCell("=HYPERLINK(1)"), "\"'=HYPERLINK(1)\"");
 assert.ok(csvDocument([["Name","Value"],["rentflow",1]]).startsWith("\\uFEFF"));
});
