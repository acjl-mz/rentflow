import test from "node:test";
import assert from "node:assert/strict";
import {calculateFinancialPerformance} from "../lib/core/financial-performance.ts";

test("M6 keeps contracted, confirmed and settled revenue distinct",()=>{
 const result=calculateFinancialPerformance({
  from:"2026-12-01",to:"2026-12-31",currencyCode:"MZN",
  vehicles:[{id:"v1",registration_number:"MZ-01",make:"Toyota",model:"Corolla",status:"available"}],
  reservations:[
   {id:"r1",vehicle_id:"v1",status:"completed",start_at:"2026-12-01T00:00:00Z",end_at:"2026-12-03T00:00:00Z",total_amount:10000,currency_code:"MZN"},
   {id:"r2",vehicle_id:"v1",status:"confirmed",start_at:"2026-12-10T00:00:00Z",end_at:"2026-12-12T00:00:00Z",total_amount:5000,currency_code:"MZN"}
  ],
  expenses:[{id:"e1",vehicle_id:"v1",category:"fuel",amount:1200,currency_code:"MZN",expense_date:"2026-12-02"}],
  charges:[{id:"c1",amount:10000,currency_code:"MZN",status:"partially_paid",due_at:"2026-12-20T00:00:00Z"}],
  payments:[{id:"p1",charge_id:"c1",amount:4000,currency_code:"MZN",status:"confirmed",confirmed_at:"2026-12-21T00:00:00Z"}],
  settlements:[{id:"s1",amount:3200,currency_code:"MZN",status:"settled",beneficiary_type:"lessor",created_at:"2026-12-21T00:00:00Z",settled_at:"2026-12-22T00:00:00Z"},{id:"s2",amount:800,currency_code:"MZN",status:"calculated",beneficiary_type:"platform",created_at:"2026-12-21T00:00:00Z",settled_at:null}]
 });
 assert.deepEqual(result.summary,{contracted_revenue:15000,confirmed_charges:4000,settled_revenue:3200,outstanding_amount:6000,expenses:1200,estimated_operating_result:8800});
 assert.equal(result.by_vehicle[0].operating_result,8800);
});

test("M6 excludes other currencies and unsettled platform distributions",()=>{
 const result=calculateFinancialPerformance({
  from:"2026-12-01",to:"2026-12-31",currencyCode:"MZN",vehicles:[],
  reservations:[{id:"r",vehicle_id:null,status:"completed",start_at:"2026-12-01T00:00:00Z",end_at:"2026-12-02T00:00:00Z",total_amount:99,currency_code:"USD"}],
  expenses:[],charges:[],payments:[],
  settlements:[{id:"s",amount:100,currency_code:"MZN",status:"settled",beneficiary_type:"platform",created_at:"2026-12-01T00:00:00Z",settled_at:"2026-12-02T00:00:00Z"}]
 });
 assert.equal(result.summary.contracted_revenue,0);
 assert.equal(result.summary.settled_revenue,0);
});

test("M6 scopes operating result to completed rentals ending in the selected period",()=>{
 const base={from:"2026-12-01",to:"2026-12-31",currencyCode:"MZN",vehicles:[],expenses:[],charges:[],payments:[],settlements:[]};
 const result=calculateFinancialPerformance({...base,reservations:[
  {id:"before",vehicle_id:null,status:"completed",start_at:"2026-11-28T00:00:00Z",end_at:"2026-11-30T23:59:59Z",total_amount:7000,currency_code:"MZN"},
  {id:"inside",vehicle_id:null,status:"completed",start_at:"2026-12-01T00:00:00Z",end_at:"2026-12-31T23:59:59Z",total_amount:5000,currency_code:"MZN"},
  {id:"future",vehicle_id:null,status:"completed",start_at:"2027-01-01T00:00:00Z",end_at:"2027-01-02T00:00:00Z",total_amount:9000,currency_code:"MZN"},
  {id:"booked",vehicle_id:null,status:"confirmed",start_at:"2026-12-10T00:00:00Z",end_at:"2026-12-12T00:00:00Z",total_amount:3000,currency_code:"MZN"}
 ]});
 assert.equal(result.summary.contracted_revenue,8000);
 assert.equal(result.summary.estimated_operating_result,5000);
});

test("M6 rejects invalid reporting periods and negative financial values",()=>{
 const base={from:"2026-12-01",to:"2026-12-31",currencyCode:"MZN",vehicles:[],reservations:[],expenses:[],charges:[],payments:[],settlements:[]};
 assert.throws(()=>calculateFinancialPerformance({...base,from:"2026-13-01"}),/Invalid reporting period/);
 assert.throws(()=>calculateFinancialPerformance({...base,expenses:[{id:"e",vehicle_id:null,category:"fuel",amount:-1,currency_code:"MZN",expense_date:"2026-12-01"}]}),/Invalid financial amount/);
});

test("M6 reports fleet utilization and inactive days for the selected period",()=>{
 const result=calculateFinancialPerformance({
  from:"2026-12-01",to:"2026-12-10",currencyCode:"MZN",
  vehicles:[
   {id:"v1",registration_number:"MZ-01",make:"Toyota",model:"Corolla",status:"available"},
   {id:"v2",registration_number:"MZ-02",make:"Honda",model:"Fit",status:"available"}
  ],
  reservations:[
   {id:"r1",vehicle_id:"v1",status:"completed",start_at:"2026-12-01T00:00:00Z",end_at:"2026-12-03T00:00:00Z",total_amount:3000,currency_code:"MZN"}
  ],expenses:[],charges:[],payments:[],settlements:[]
 });
 assert.equal(result.fleet.period_days,10);
 assert.equal(result.fleet.average_utilization_rate,15);
 assert.equal(result.fleet.inactive_vehicle_count,1);
 assert.equal(result.by_vehicle.find(v=>v.vehicle_id==="v1").reserved_days,3);
 assert.equal(result.by_vehicle.find(v=>v.vehicle_id==="v2").inactive_days,10);
});

test("M6 utilization counts overlapping reservations once per calendar day",()=>{
 const result=calculateFinancialPerformance({
  from:"2026-12-01",to:"2026-12-10",currencyCode:"MZN",
  vehicles:[{id:"v1",registration_number:"MZ-01",make:"Toyota",model:"Corolla",status:"available"}],
  reservations:[
   {id:"r1",vehicle_id:"v1",status:"confirmed",start_at:"2026-12-01T00:00:00Z",end_at:"2026-12-04T00:00:00Z",total_amount:1000,currency_code:"MZN"},
   {id:"r2",vehicle_id:"v1",status:"completed",start_at:"2026-12-03T00:00:00Z",end_at:"2026-12-06T00:00:00Z",total_amount:1000,currency_code:"MZN"}
  ],expenses:[],charges:[],payments:[],settlements:[]
 });
 assert.equal(result.by_vehicle[0].reserved_days,6);
 assert.equal(result.by_vehicle[0].inactive_days,4);
 assert.equal(result.by_vehicle[0].utilization_rate,60);
});

test("M6 rejects impossible calendar dates and ignores reservations without a currency",()=>{
 const base={from:"2026-12-01",to:"2026-12-31",currencyCode:"MZN",vehicles:[],reservations:[],expenses:[],charges:[],payments:[],settlements:[]};
 assert.throws(()=>calculateFinancialPerformance({...base,from:"2026-02-30"}),/Invalid reporting period/);
 const result=calculateFinancialPerformance({...base,reservations:[
  {id:"missing-currency",vehicle_id:null,status:"completed",start_at:"2026-12-01T00:00:00Z",end_at:"2026-12-02T00:00:00Z",total_amount:100}
 ]});
 assert.equal(result.summary.contracted_revenue,0);
 assert.equal(result.summary.estimated_operating_result,0);
});

test("M6 counts partial-hour reservations on every UTC calendar day they touch",()=>{
 const result=calculateFinancialPerformance({
  from:"2026-12-01",to:"2026-12-05",currencyCode:"MZN",
  vehicles:[{id:"v1",registration_number:"MZ-01",make:"Toyota",model:"Corolla",status:"available"}],
  reservations:[
   {id:"late",vehicle_id:"v1",status:"confirmed",start_at:"2026-12-01T23:30:00Z",end_at:"2026-12-02T00:30:00Z",total_amount:500,currency_code:"MZN"},
   {id:"overlap",vehicle_id:"v1",status:"completed",start_at:"2026-12-02T12:00:00Z",end_at:"2026-12-02T13:00:00Z",total_amount:500,currency_code:"MZN"}
  ],expenses:[],charges:[],payments:[],settlements:[]
 });
 assert.equal(result.by_vehicle[0].reserved_days,2);
 assert.equal(result.by_vehicle[0].inactive_days,3);
 assert.equal(result.by_vehicle[0].utilization_rate,40);
});

test("M6 reports outstanding balance as global position after all confirmed payments",()=>{
 const result=calculateFinancialPerformance({
  from:"2026-12-01",to:"2026-12-31",currencyCode:"MZN",vehicles:[],reservations:[],expenses:[],
  charges:[{id:"c1",amount:10000,currency_code:"MZN",status:"partially_paid",due_at:"2026-11-01T00:00:00Z"}],
  payments:[{id:"p1",charge_id:"c1",amount:6500,currency_code:"MZN",status:"confirmed",confirmed_at:"2026-11-15T00:00:00Z"}],
  settlements:[]
 });
 assert.equal(result.summary.confirmed_charges,0);
 assert.equal(result.summary.outstanding_amount,3500);
 assert.ok(result.limitations.some(item=>item.includes("posição global das cobranças")));
});

test("M6 utilization includes reservations without currency while financial totals exclude them",()=>{
 const result=calculateFinancialPerformance({
  from:"2026-12-01",to:"2026-12-05",currencyCode:"MZN",
  vehicles:[{id:"v1",registration_number:"MZ-01",make:"Toyota",model:"Corolla",status:"available"}],
  reservations:[{id:"legacy",vehicle_id:"v1",status:"confirmed",start_at:"2026-12-02T08:00:00Z",end_at:"2026-12-03T08:00:00Z",total_amount:9000}],
  expenses:[],charges:[],payments:[],settlements:[]
 });
 assert.equal(result.summary.contracted_revenue,0);
 assert.equal(result.by_vehicle[0].reserved_days,2);
 assert.equal(result.by_vehicle[0].utilization_rate,40);
});
