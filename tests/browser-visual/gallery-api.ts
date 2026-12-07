// Synthetic catalog for screenshot review; planning actions affect this tab only. Imported by the visual fixture only.
import type * as client from "../../apps/web/src/shared/api/api-client";
type Result<K extends keyof typeof client> = Awaited<ReturnType<(typeof client)[K]>>;
const plant = { id: "p1", name: "EFG Vyškov BPS", code: "VYS", active: true, version: 1, timeZone: "Europe/Prague" };
const locations = [
  { id: "l1", plantId: "p1", code: "HALA", name: "Příjmová hala", active: true, version: 1 },
  { id: "l2", plantId: "p1", code: "UPG", name: "Upgrading", active: true, version: 1 },
  { id: "l3", plantId: "p1", code: "BPS", name: "Technologie BPS", active: true, version: 1 },
] satisfies Result<"listLocations">;
const devices = [
  { id: "d1", plantId: "p1", locationId: "l1", code: "HUN", name: "HUNNING", qrIdentifier: "00000000-0000-4000-8000-000000000001", qrCode: "VYS00001", active: true, version: 1 },
  { id: "d2", plantId: "p1", locationId: "l1", code: "WAP", name: "WAP Kärcher", qrIdentifier: "00000000-0000-4000-8000-000000000002", qrCode: "VYS00002", active: true, version: 1 },
  { id: "d3", plantId: "p1", locationId: "l2", code: "KOMP", name: "Kompresor biometanu", qrIdentifier: "00000000-0000-4000-8000-000000000003", qrCode: "VYS00003", active: true, version: 1 },
  { id: "d4", plantId: "p1", locationId: "l3", code: "SEP", name: "Separátor a koncový sklad", qrIdentifier: "00000000-0000-4000-8000-000000000004", qrCode: "VYS00004", active: true, version: 1 },
  { id: "d5", plantId: "p1", locationId: "l3", code: "CER", name: "Záložní čerpadlo", qrIdentifier: "00000000-0000-4000-8000-000000000005", qrCode: "VYS00005", active: false, version: 2 },
] satisfies Result<"listDevices">;
const groups = [
  { id: "g1", plantId: "p1", code: "PH", name: "Příjmová hala Vyškov", active: true, version: 2 },
  { id: "g2", plantId: "p1", code: "UPG", name: "Upgrading Vyškov", active: true, version: 1 },
  { id: "g3", plantId: "p1", code: "BPS", name: "Technologie BPS", active: true, version: 1 },
] satisfies Result<"listTaskGroups">;
const definitions = [
  ["HUNNING – Kontrola hladiny jímky na konci šneku", "d1", "g1", "NONE", null, null],
  ["HUNNING – Kontrola těsnosti spojů a potrubí", "d1", "g1", "NONE", null, "OK"],
  ["WAP Kärcher – Před zapnutím odvzdušnit (odpustit vodu z pistole)", "d2", "g1", "NONE", null, "INFO"],
  ["Kompresor – Ruční odečet provozních motohodin", "d3", "g2", "HOURS", "h", null],
  ["Kompresor – Kontrola tlaku oleje", "d3", "g2", "NUMBER", "bar", "MINOR"],
  ["Separátor a koncový sklad – Kontrola těsnosti a funkčnosti separátoru", "d4", "g3", "NONE", null, "MAJOR"],
  ["Koncový sklad – Kontrola hladiny", "d4", "g3", "NONE", null, null],
] as const;
const tasks: Result<"listTasks">["items"] = definitions.map(([name, deviceId, groupId, valueKind, unit], index) => {
  const version = {
    id: `v${index+1}`, taskId: `t${index+1}`, revision: 1, name,
    instructions: index === 0 ? "Zkontrolujte hladinu jímky, těsnost spojů a případnou závadu popište v komentáři." : "Proveďte vizuální kontrolu zařízení. Odchylky zaznamenejte v komentáři.",
    effectiveFromDate: "2026-11-01", enabled: true, required: index !== 6,
    valueKind, unit, scale: valueKind === "NONE" ? null : 1,
    scheduleKind: "RECURRING" as const, intervalUnit: index === 5 ? "WEEK" as const : "DAY" as const,
    intervalCount: 1, anchorDate: "2026-11-01",
  };
  return { id: `t${index+1}`, plantId: "p1", deviceId, taskGroupId: groupId, deviceName: devices.find(d=>d.id===deviceId)!.name,
    deviceQrCode: devices.find(d=>d.id===deviceId)!.qrCode, scheduledTomorrow: false,
    groupName: groups.find(g=>g.id===groupId)!.name, currentVersion: version, latestVersion: version, lastResult: {id:`r${index}`,inspectionId:"i1",observedAt:"2026-11-20T10:30:00Z",businessDate:"2026-11-20",outcome:(["OK","MINOR","MAJOR","INFO"] as const)[index%4]!,name,comment:null,value:null,unit:null} };
});
function execution(groupIndex: number): Result<"getExecution"> {
  const group = groups[groupIndex]!;
  const items = tasks.filter(t=>t.taskGroupId===group.id).map(t=>{
    const index=tasks.indexOf(t);
    const outcome=definitions[index]![5];
    return { occurrenceId: `o${index+1}`, taskId: t.id, deviceId: t.deviceId, deviceName:t.deviceName, required:t.currentVersion!.required, definition:t.currentVersion!,
      result: outcome ? { outcome, comment: outcome === "INFO" ? "Zařízení je odstavené. Kontrola dnes nebyla fyzicky provedena." : outcome === "MINOR" ? "Drobné prosakování spoje, předáno vedoucímu provozu." : outcome === "MAJOR" ? "Netěsnost potrubí. Zařízení odstaveno a předáno k opravě." : null,
        numericValue: t.currentVersion!.valueKind==="NUMBER" ? "4.2":null, readingId:null, observedAt:"2026-11-21T08:00:00Z" } : null };
  });
  const documented=items.filter(i=>i.result).length;
  const required=items.filter(i=>i.required).length;
  const summary={ total:items.length, required, remainingRequired:items.filter(i=>i.required&&!i.result).length, documented,
    physicallyPerformed:items.filter(i=>i.result&&i.result.outcome!=="INFO").length,
    ok:items.filter(i=>i.result?.outcome==="OK").length, minor:items.filter(i=>i.result?.outcome==="MINOR").length,
    major:items.filter(i=>i.result?.outcome==="MAJOR").length,info:items.filter(i=>i.result?.outcome==="INFO").length };
  return { id:`e${groupIndex+1}`, plantId:plant.id,taskGroupId:group.id,groupName:group.name,performerId:"u1",assignmentId:`a${groupIndex+1}`,
    businessDate:"2026-11-21",state:"DRAFT",version:1,startedAt:"2026-11-21T07:00:00Z",serverTime:"2026-11-21T08:00:00Z",timeZone:plant.timeZone,dayClosed:false,canEdit:true,summary,items };
}
const users = ["Operátor A", "Vedoucí B", "Servisní technik C", "Manažer D", "Administrátor E"].map((displayName, i)=>({id:`u${i+1}`,objectId:`00000000-0000-4000-8000-00000000000${i+1}`,displayName,roleCode:(["OPERATOR","SUPERVISOR","TECHNICIAN","MANAGER","ADMIN"] as const)[i]!,active:true,version:1,editable:true,memberships:[{plantId:"p1",active:true}]})) satisfies Result<"listUsers">["items"];
const reading = { id:"r1",deviceId:"d1",valueHours:"12540.5",decreaseAllowed:false,observedAt:"2026-11-21T07:15:00Z",recordedAt:"2026-11-21T07:16:00Z",recordedBy:"u1",source:"MANUAL" as const,replacesReadingId:null,reason:null,operationId:"00000000-0000-4000-8000-000000000099" };
const report = {id:"i1",plantId:"p1",plantName:plant.name,performerId:"u1",performerName:"Operátor A",performerEmail:"operator@example.invalid",timeZone:plant.timeZone,businessDate:"2026-11-20",submittedAt:"2026-11-20T15:30:00Z",late:false,visibleGroups:1,summary:{...execution(0).summary,remainingRequired:0,documented:3,physicallyPerformed:2,ok:2,info:1}};
const scheduled = new Set<string>();
export async function galleryApi(path: string, init: RequestInit = {}) {
  const targetTask = /^\/tasks\/(t\d+)\/tomorrow$/.exec(path)?.[1];
  if (targetTask && init.method === "POST") {
    const t=tasks.find(t=>t.id===targetTask); if(!t) throw new Error("Kontrola nenalezena.");
    scheduled.add(targetTask);
    return {id:`s-${targetTask}`,taskId:targetTask,date:"2026-11-22",postponed:targetTask === "t1"};
  }
  if (init.method && init.method !== "GET") throw new Error("Toto je náhled se syntetickými daty. Správní změny se neukládají.");
  if (/^\/devices\/d\d+\/resources(?:\?|$)/.test(path)) return { files: [], documentationUrl: null };
  if(path === "/plants") return [plant];
  if(path.startsWith("/locations?")) return locations;
  if(path.startsWith("/devices?")) return devices;
  if(path.startsWith("/task-groups?")) return groups;
  if(path.startsWith("/tasks?")) {
    const q=new URLSearchParams(path.split("?")[1]);
    const normalize=(s:string)=>s.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
    const filtered=tasks.filter(t=>(!q.get("search") || normalize(`${t.currentVersion!.name} ${t.deviceName} ${t.deviceQrCode}`).includes(normalize(q.get("search")!))) && (!q.get("required") || t.currentVersion!.required === (q.get("required")==="required")) && (!q.get("taskGroupId") || t.taskGroupId===q.get("taskGroupId")) && (!q.get("deviceId") || t.deviceId===q.get("deviceId")) && (!q.get("lastCheck") || q.get("lastCheck")==="week" || q.get("lastCheck")==="month"));
    const pageSize=Number(q.get("pageSize")??20), page=Math.min(Number(q.get("page")??1),Math.max(1,Math.ceil(filtered.length/pageSize)));
    return {items:filtered.slice((page-1)*pageSize,page*pageSize).map(t=>({...t,scheduledTomorrow:scheduled.has(t.id)})),total:filtered.length,page,pageSize,today:"2026-11-21",timeZone:plant.timeZone};
  }
  if(/^\/tasks\/t\d+\/versions$/.test(path)) {const t=tasks.find(t=>path.includes(`/${t.id}/`))!;return {timeZone:plant.timeZone,versions:[t.currentVersion]};}
  if(path.includes("/results?")) {
    const task = tasks.find(t => path.split("/")[2] === t.id);
    return {page:1,total:task?.lastResult ? 1 : 0,timeZone:plant.timeZone,items:task?.lastResult ? [task.lastResult] : []};
  }
  if(path.includes("/plan?")) return {plantId:"p1",date:"2026-11-21",today:"2026-11-21",timeZone:plant.timeZone,serverTime:"2026-11-21T08:00:00Z",groups:groups.map((g,i)=>{const e=execution(i);return {...g,assignmentStatus:"ASSIGNED",performerName:"Operátor A",performerId:"u1",executionId:e.id,version:1,state:e.state,canStart:false,summary:e.summary,items:e.items};})};
  if(/^\/executions\/e\d+$/.test(path)) return execution(Number(path.slice(-1))-1);
  if(path.startsWith("/inspections?")) return {items:[report],page:1,total:1};
  if(path === "/inspections/i1") {const e=execution(0);return {...report,groups:[{...e,businessDate:report.businessDate,state:"SUBMITTED",canEdit:false,items:e.items.map((it,i)=>({...it,result:{outcome:i===2?"INFO":"OK",comment:i===2?"Zařízení odstaveno.":null,numericValue:null,readingId:null,observedAt:"2026-11-20T10:30:00Z"}}))}],readingCorrections:[]};}
  if(path.startsWith("/users?")) return {items:users,total:users.length,page:1};
  if(path.endsWith("/performers")) return users.map(({id,displayName,roleCode})=>({id,displayName,roleCode}));
  if(path.endsWith("/assignments")) return {groupVersion:2,today:"2026-11-21",timeZone:plant.timeZone,items:[{id:"a1",plantId:"p1",taskGroupId:path.split("/")[2],performerId:"u1",validFromDate:"2026-11-01",validToDate:null,createdBy:"u5",createdAt:"2026-11-01T08:00:00Z",version:1}]};
  if(path.includes("/readings?")) {const r={...reading,deviceId:path.split("/")[2]};return {items:[{original:r,effective:r,corrections:[]}],page:1,total:1};}
  if(path.startsWith("/audit?")) return {items:[{id:"au1",action:"TASK_VERSION_PUBLISHED",entityId:"t1",actor:"Vedoucí B",requestId:null,occurredAt:"2026-11-20T09:00:00Z",beforeJson:null,afterJson:JSON.stringify({name:tasks[0]!.currentVersion!.name,revision:1})}],total:1,page:1};
  throw new Error(`Náhled nemá připravená data pro ${path}.`);
}
