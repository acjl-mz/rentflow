export type ExecutiveVehicle = {
 vehicle_id:string;registration_number:string;make:string;model:string;utilization_rate:number;completed_rentals:number;
 contracted_revenue:number;expenses:number;operating_result:number;
};
export type ExecutivePerformanceReport = {
 period:{from:string;to:string};currency_code:string;
 summary:{contracted_revenue:number;confirmed_charges:number;settled_revenue:number;outstanding_amount:number;expenses:number;estimated_operating_result:number};
 fleet:{period_days:number;vehicles:number;average_utilization_rate:number;inactive_vehicle_count:number};
 by_vehicle:ExecutiveVehicle[];
 expenses_by_category:Array<{category:string;total:number}>;
};
export type ExecutiveSignal = {id:string;title:string;detail:string;kind:"info"|"attention"};
export function buildExecutiveDashboardModel(report:ExecutivePerformanceReport){
 const vehicles=[...report.by_vehicle].sort((a,b)=>b.utilization_rate-a.utilization_rate||a.registration_number.localeCompare(b.registration_number));
 const categories=[...report.expenses_by_category].sort((a,b)=>b.total-a.total||a.category.localeCompare(b.category));
 const signals:ExecutiveSignal[]=[];
 if(report.fleet.vehicles===0)signals.push({id:"fleet-empty",title:"Frota ainda não registada",detail:"Registe as viaturas para acompanhar utilização e desempenho operacional.",kind:"info"});
 if(report.summary.contracted_revenue===0)signals.push({id:"no-revenue",title:"Sem receita contratada no período",detail:"Não existem alugueres concluídos ou confirmados com receita na moeda do negócio neste período.",kind:"info"});
 if(report.summary.outstanding_amount>0)signals.push({id:"outstanding",title:"Existem cobranças com saldo em aberto",detail:"Consulte a posição global e acompanhe a regularização das cobranças.",kind:"attention"});
 if(report.fleet.inactive_vehicle_count>0)signals.push({id:"inactive-fleet",title:"Viaturas sem dias reservados",detail:report.fleet.inactive_vehicle_count+" viatura(s) não apresentam dias reservados no período seleccionado.",kind:"info"});
 if(report.summary.estimated_operating_result<0)signals.push({id:"negative-result",title:"Resultado operacional estimado negativo",detail:"As despesas registadas excedem a receita de alugueres concluídos no período.",kind:"attention"});
 return {mostUtilizedVehicle:vehicles[0]??null,topExpenseCategory:categories[0]??null,signals};
}
