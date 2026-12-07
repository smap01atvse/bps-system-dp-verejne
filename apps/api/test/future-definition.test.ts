import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {TasksService} from "../src/tasks/tasks";
import {dateValue} from "../src/tasks/calendar";
import {Database} from "../src/database";
const definition={name:"Kontrola",instructions:"Pokyn",enabled:true,required:true,valueKind:"NONE",unit:null,scale:null,scheduleKind:"RECURRING",intervalUnit:"DAY",intervalCount:1,anchorDate:"2026-11-26",effectiveFromDate:"2026-11-26"};
function fixture(){
 const id=randomUUID(),plantId=randomUUID();
 const state={now:new Date("2026-11-25T12:00:00Z"),used:false,role:"ADMIN",writes:0,previous:null as null|{effectiveFromDate:Date},audits:[] as {action:string;beforeJson:string;afterJson:string}[],row:{...definition,id:randomUUID(),taskId:id,revision:1,effectiveFromDate:dateValue(definition.effectiveFromDate),anchorDate:dateValue(definition.anchorDate)}};
 const tx={
  $queryRaw:async()=>[],user:{findUnique:async()=>({id:randomUUID(),roleCode:state.role,active:true,userPlants:[{plantId,active:true}]})},
  plant:{findUnique:async()=>({id:plantId,active:true,timeZone:"Europe/Prague"})},task:{findUnique:async()=>({id,plantId,taskGroupId:randomUUID()})},
  taskOccurrence:{findFirst:async()=>state.used?{id:randomUUID()}:null},
  taskVersion:{findFirst:async(q:{where:{revision?:unknown}})=>q.where.revision?state.previous:{...state.row},
   update:async({data}:{data:Record<string,unknown>})=>{state.writes++;state.row={...state.row,...data};return {...state.row};},
   create:async({data}:{data:Record<string,unknown>})=>{state.writes++;state.row={...state.row,...data,id:randomUUID()};return {...state.row};}},
  auditEvent:{create:async({data}:{data:typeof state.audits[number]})=>{state.audits.push(data);}},
 };
 const clock={now:()=>state.now};
 const service=new TasksService({$transaction:async(fn:(t:typeof tx)=>Promise<unknown>)=>fn(tx)} as unknown as Database,clock);
 const publish=(changes:Record<string,unknown>={})=>service.publish({tenantId:randomUUID(),objectId:randomUUID()},id,{...definition,expectedLatestRevision:state.row.revision,...changes});
 return {state,clock,publish};
}
test("future corrections retain effective date and id; audit and optimistic revision protect concurrent editors",async()=>{
 const {state,publish}=fixture();const originalId=state.row.id;
 await publish();assert.equal(state.writes,0);assert.equal(state.audits.length,0);
 state.role="OPERATOR";await assert.rejects(publish({name:"Denied"}));state.role="ADMIN";
 state.used=true;await assert.rejects(publish({name:"Used"}));state.used=false;
 const fixed=await publish({name:"Corrected"});assert.equal(fixed.id,originalId);assert.equal(fixed.effectiveFromDate,"2026-11-26");assert.equal(fixed.revision,2);
 assert.equal(state.audits[0]?.action,"TASK_FUTURE_VERSION_CORRECTED");assert.equal(JSON.parse(state.audits[0]!.beforeJson).name,"Kontrola");
 await assert.rejects(publish({name:"Stale",expectedLatestRevision:1}));assert.equal(state.writes,1);
 await publish({name:"Corrected"});assert.equal(state.writes,1);
 state.previous={effectiveFromDate:dateValue("2026-11-27")};await assert.rejects(publish({effectiveFromDate:"2026-11-27"}));state.previous=null;
 await publish({effectiveFromDate:"2026-11-30"});const back=await publish();assert.equal(back.effectiveFromDate,"2026-11-26");assert.equal(back.id,originalId);
 state.now=new Date("2026-11-26T12:00:00Z");const next=await publish({name:"Next",effectiveFromDate:"2026-11-27"});assert.notEqual(next.id,originalId);assert.equal(state.audits.at(-1)?.action,"TASK_VERSION_PUBLISHED");
});
test("future correction refuses a write crossing the plant local midnight",async()=>{
 const {state,clock,publish}=fixture();let calls=0;
 clock.now=()=>new Date(calls++===0?"2026-11-25T22:59:59Z":"2026-11-25T23:00:00Z");
 await assert.rejects(publish({name:"Changed"}),/DAY_CLOSED/);assert.equal(state.writes,0);
});
