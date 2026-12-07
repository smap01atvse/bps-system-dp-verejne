import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomUUID} from 'node:crypto';
import {ForbiddenException,ConflictException,NotFoundException} from '@nestjs/common';
import {memoryDb} from './service-test-db';
import {ServiceWorkflow} from '../src/service/service';
const clock={now:()=>new Date('2026-11-29T12:00:00Z')};
function setup(){const m=memoryDb(),s=new ServiceWorkflow(m.db,clock);const o=m.rows.taskOccurrence![0]!;m.rows.taskGroupAssignment!.push({plantId:m.plant.id,performerId:m.rows.user![0]!.id,taskGroupId:o.taskGroupId,validFromDate:new Date('2026-01-01'),validToDate:null});return {...m,s};}
function review(m:ReturnType<typeof setup>,outcome='MINOR',serviceMode='INTERNAL'){return {id:randomUUID(),expectedRevision:0,state:'REVIEWED',comment:'',assessments:[{occurrenceId:m.occurrenceId,outcome,serviceMode,comment:'Zkontrolovat řemen'}]};}
test('report review confirms a service case exactly once, original result remains untouched and incomplete reviews fail',async()=>{
 const m=setup(),input=review(m);await assert.rejects(m.s.reviews(m.operator,m.inspectionId,input),ForbiddenException);
 await assert.rejects(m.s.reviews(m.supervisor,m.inspectionId,{...input,assessments:[]}),ConflictException);
 await m.s.reviews(m.technician,m.inspectionId,input);await m.s.reviews(m.technician,m.inspectionId,input);
 assert.equal(m.rows.confirmedFault!.length,1);assert.equal(m.rows.reportReview!.length,1);assert.equal(m.rows.taskOccurrence![0]!.inspectionResult.outcome,'MINOR');
 await assert.rejects(m.s.reviews(m.supervisor,m.inspectionId,{...input,id:randomUUID()}),ConflictException);
 const cases=await m.s.cases(m.operator,{plantId:m.plant.id});assert.equal(cases.length,1);assert.equal(cases[0]!.canRepair,true);
});
test('only MINOR/MAJOR can require service, NONE does not enter service list and a change cancels pending case',async()=>{
 const m=setup(),input=review(m,'OK','INTERNAL');await assert.rejects(m.s.reviews(m.supervisor,m.inspectionId,input),ConflictException);
 await m.s.reviews(m.supervisor,m.inspectionId,review(m,'MINOR','NONE'));assert.equal(m.rows.confirmedFault!.length,0);
 const next={...review(m),expectedRevision:1};await m.s.reviews(m.supervisor,m.inspectionId,next);
 await m.s.reviews(m.supervisor,m.inspectionId,{...review(m,'MINOR','NONE'),expectedRevision:2});assert.equal(m.rows.confirmedFault![0]!.state,'CANCELLED');assert.equal((await m.s.cases(m.operator,{plantId:m.plant.id})).length,0);
});
test('collective inspection stores No as a historical attempt, Yes closes, replay is idempotent and stale version fails',async()=>{
 const m=setup();await m.s.reviews(m.supervisor,m.inspectionId,review(m));const f=m.rows.confirmedFault![0]!;
 const no={id:randomUUID(),plantId:m.plant.id,items:[{faultId:f.id,expectedVersion:1,repaired:false,note:'Čekáme na díl'}]};await m.s.submitInspection(m.operator,no);await m.s.submitInspection(m.operator,no);
 assert.equal(m.rows.serviceInspection!.length,1);assert.equal(m.rows.serviceInspectionItem![0]!.repaired,false);assert.equal(f.state,'OPEN');assert.equal(f.version,2);
 await assert.rejects(m.s.submitInspection(m.operator,{...no,id:randomUUID()}),ConflictException);
 const yes={...no,id:randomUUID(),items:[{...no.items[0]!,expectedVersion:2,repaired:true,note:'Výměna'}]};await m.s.submitInspection(m.operator,yes);assert.equal(m.rows.confirmedFault![0]!.state,'CLOSED');assert.equal((await m.s.cases(m.operator,{plantId:m.plant.id})).length,0);
 const history=await m.s.inspectionHistory(m.supervisor,{plantId:m.plant.id});assert.equal(history.total,2);assert.equal(history.items.flatMap(r=>r.items).filter(i=>i.repaired).length,1);
 await assert.rejects(m.s.inspectionHistory(m.operator,{plantId:m.plant.id}),ForbiddenException);
});
test('operator can see assigned major fault but cannot write it, revoked group and foreign plant cannot be used',async()=>{
 const m=setup();await m.s.reviews(m.supervisor,m.inspectionId,review(m,'MAJOR','EXTERNAL'));const f=m.rows.confirmedFault![0]!;const cases=await m.s.cases(m.operator,{plantId:m.plant.id});assert.equal(cases[0]!.canRepair,false);
 const body={id:randomUUID(),plantId:m.plant.id,items:[{faultId:f.id,expectedVersion:1,repaired:false,note:''}]};await assert.rejects(m.s.submitInspection(m.operator,body),ForbiddenException);
 await assert.rejects(m.s.cases(m.outside,{plantId:m.plant.id}),NotFoundException);
 m.rows.taskGroupAssignment!.length=0;assert.equal((await m.s.cases(m.operator,{plantId:m.plant.id})).length,0);await assert.rejects(m.s.submitInspection(m.operator,body),NotFoundException);
 await m.s.submitInspection(m.technician,{...body,items:[{...body.items[0]!,repaired:true}]});assert.equal(m.rows.confirmedFault![0]!.state,'CLOSED');
});
test('batch validation is atomic when one row is unauthorized and archive preserves full service decisions',async()=>{
 const m=setup(),second={...m.rows.taskOccurrence![0]!,id:randomUUID(),inspectionResult:{outcome:'MAJOR'}};m.rows.taskOccurrence!.push(second);
 const input=review(m);input.assessments.push({...input.assessments[0]!,occurrenceId:second.id,outcome:'MAJOR'});await m.s.reviews(m.supervisor,m.inspectionId,input);
 const cases=m.rows.confirmedFault!;await assert.rejects(m.s.submitInspection(m.operator,{id:randomUUID(),plantId:m.plant.id,items:cases.map(f=>({faultId:f.id,expectedVersion:1,repaired:true,note:''}))}),ForbiddenException);assert.equal(m.rows.serviceInspection!.length,0);assert.equal(m.rows.confirmedFault![0]!.state,'OPEN');
 await m.s.reviews(m.supervisor,m.inspectionId,{...input,id:randomUUID(),expectedRevision:1,state:'ARCHIVED'});await assert.rejects(m.s.reviews(m.supervisor,m.inspectionId,{...input,id:randomUUID(),expectedRevision:2}),ConflictException);
});

test('operator may read a visible report subset without receiving its global review notes',async()=>{
 const m=setup();await m.s.reviews(m.supervisor,m.inspectionId,review(m));
 m.rows.inspection![0]!.performerId=randomUUID();
 const result=await m.s.reviews(m.operator,m.inspectionId);
 assert.deepEqual(result,{canReview:false,items:[],restricted:true});
});
