import test from "node:test";
import assert from "node:assert/strict";
import {buildExecutiveDashboardModel} from "../lib/core/executive-dashboard.ts";
const report={
 period:{from:"2026-12-01",to:"2026-12-31"},currency_code:"MZN",
 summary:{contracted_revenue:12000,confirmed_charges:8000,settled_revenue:6400,outstanding_amount:2000,expenses:3000,estimated_operating_result:9000},
 fleet:{period_days:31,vehicles:2,average_utilization_rate:42.5,inactive_vehicle_count:1},
 by_vehicle:[
  {vehicle_id:"v1",registration_number:"MZ-01",make:"Toyota",model:"Corolla",utilization_rate:60,completed_rentals:2},
  {vehicle_id:"v2",registration_number:"MZ-02",make:"Honda",model:"Fit",utilization_rate:25,completed_rentals:1}
 ],
 expenses_by_category:[{category:"fuel",total:2500},{category:"maintenance",total:500}]
};
test("M6 executive dashboard selects the leading vehicle and expense category without altering source data",()=>{
 const model=buildExecutiveDashboardModel(report);
 assert.equal(model.mostUtilizedVehicle?.vehicle_id,"v1");
 assert.equal(model.topExpenseCategory?.category,"fuel");
 assert.ok(model.signals.some(signal=>signal.id==="outstanding"));
 assert.ok(model.signals.some(signal=>signal.id==="inactive-fleet"));
 assert.equal(report.by_vehicle[0].utilization_rate,60);
});
test("M6 executive dashboard handles an empty business without fabricated highlights",()=>{
 const model=buildExecutiveDashboardModel({...report,summary:{...report.summary,contracted_revenue:0,outstanding_amount:0,estimated_operating_result:0},fleet:{period_days:31,vehicles:0,average_utilization_rate:0,inactive_vehicle_count:0},by_vehicle:[],expenses_by_category:[]});
 assert.equal(model.mostUtilizedVehicle,null);
 assert.equal(model.topExpenseCategory,null);
 assert.ok(model.signals.some(signal=>signal.id==="fleet-empty"));
 assert.ok(model.signals.some(signal=>signal.id==="no-revenue"));
});
test("M6 executive dashboard flags a negative estimated operating result explicitly",()=>{
 const model=buildExecutiveDashboardModel({...report,summary:{...report.summary,estimated_operating_result:-100}});
 assert.ok(model.signals.some(signal=>signal.id==="negative-result"&&signal.kind==="attention"));
});
