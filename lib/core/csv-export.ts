export function csvCell(value:unknown):string {
 const raw=value===null||value===undefined?"":String(value);
 const safe=/^[\s]*[=+\-@]/.test(raw)?"'"+raw:raw;
 return '"'+safe.replace(/"/g,'""')+'"';
}
export function csvDocument(rows:Array<Array<unknown>>):string {
 return "\uFEFF"+rows.map(row=>row.map(csvCell).join(";")).join("\r\n");
}
export function csvResponse(rows:Array<Array<unknown>>,filename:string):Response {
 return new Response(csvDocument(rows),{headers:{
  "Content-Type":"text/csv; charset=utf-8",
  "Content-Disposition":'attachment; filename="'+filename.replace(/[^a-zA-Z0-9._-]/g,"_")+'"',
  "Cache-Control":"private, no-store"
 }});
}
