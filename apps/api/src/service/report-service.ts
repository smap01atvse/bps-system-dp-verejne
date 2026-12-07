import {ConflictException,ForbiddenException,NotFoundException} from '@nestjs/common';
import {Prisma} from '@prisma/client';
import {createHash, randomUUID} from 'node:crypto';
import {z} from 'zod';
import {Database} from '../database';
import {Identity} from '../auth';
import {Actor} from '../policy';
import {Clock} from '../clock';
import {accessiblePlant,audit,domainTransaction,parse} from '../domain-context';
import {businessDate} from '../assignment-range';
import {dateValue} from '../tasks/calendar';
import {reviewInput,inspectionSubmit,plantQuery,serviceQuery} from './contracts';
import {assertReview,canReviewReport,canRepairCase} from './rules';
export const requestHash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const stamp=<T extends {createdAt:Date}>(v:T)=>({...v,createdAt:v.createdAt.toISOString()});
export async function currentGroups(tx:Prisma.TransactionClient,a:Actor,plantId:string,timeZone:string,now:Date){
 if(a.roleCode!=='OPERATOR')return undefined;
 const today=dateValue(businessDate(now,timeZone));
 return (await tx.taskGroupAssignment.findMany({where:{plantId,performerId:a.id,validFromDate:{lte:today},OR:[{validToDate:null},{validToDate:{gt:today}}]},select:{taskGroupId:true}})).map(x=>x.taskGroupId);
}
async function notify(tx:Prisma.TransactionClient,eventId:string,plantId:string,kind:string,sourceId:string){
 await tx.notificationEvent.create({data:{id:eventId,plantId,kind,...(kind==='MAJOR_FAULT'?{reviewId:sourceId}:{serviceInspectionId:sourceId})}});
 const users=await tx.user.findMany({where:{active:true,roleCode:{in:['ADMIN','SUPERVISOR']},OR:[{roleCode:'ADMIN'},{userPlants:{some:{plantId,active:true}}}]},select:{id:true}});
 for(const u of users)await tx.notificationDelivery.create({data:{eventId,plantId,recipientId:u.id,kind}});
}
export const sourceInclude={taskVersion:true,inspectionResult:{include:{deviceReading:true}},dailyGroupExecution:true} satisfies Prisma.TaskOccurrenceInclude;
export function reviewReport(db:Database,clock:Clock,identity:Identity,raw:string,input?:unknown){
 const id=parse(z.uuid(),raw),dto=input===undefined?undefined:parse(reviewInput,input);
 return domainTransaction(db,identity,!!dto,async(tx,a)=>{
  const report=await tx.inspection.findUnique({where:{id}});if(!report)throw new NotFoundException();
  const plant=await accessiblePlant(tx,a,report.plantId);
  // Whole-report reviews must never expose another operator's notes through a partially visible report.
  if(a.roleCode==='OPERATOR'&&report.performerId!==a.id){
   if(dto)throw new ForbiddenException();
   const groups=await currentGroups(tx,a,plant.id,plant.timeZone,clock.now());
   const visible=await tx.inspection.findFirst({where:{id,dailyGroupExecutions:{some:{OR:[{performerId:a.id},{taskGroupId:{in:groups??[]}}]}}}});
   if(!visible)throw new NotFoundException();
   return {canReview:false,items:[],restricted:true};
  }
  const rows=await tx.reportReview.findMany({where:{inspectionId:id},orderBy:{revision:'desc'}});
  if(dto){
   if(!canReviewReport(a))throw new ForbiddenException();
   const h=requestHash({inspectionId:id,...dto}),old=await tx.reportReview.findUnique({where:{id:dto.id}});
   if(old){if(old.inspectionId!==id||old.actorId!==a.id||old.requestHash!==h)throw new ConflictException();return {id:old.id};}
   assertReview(rows[0],dto.expectedRevision,dto.state);
   const sources=await tx.taskOccurrence.findMany({where:{dailyGroupExecution:{inspectionId:id},scheduleDeferrals:{none:{}},inspectionResult:{outcome:{not:null}}},include:sourceInclude});
   const canonical=[...dto.assessments].sort((a,b)=>a.occurrenceId.localeCompare(b.occurrenceId));
   // Every result is assessed, including rows hidden by the 'faults only' presentation filter.
   if(canonical.length!==sources.length||canonical.some(item=>!sources.some(o=>o.id===item.occurrenceId)))throw new ConflictException('Zhodnoťte všechny výsledky reportu.');
   if(canonical.some(i=>(!['MINOR','MAJOR'].includes(i.outcome)&&i.serviceMode!=='NONE')))throw new ConflictException('Servis lze určit pouze u závady.');
   if(dto.state==='ARCHIVED'){
    const previous=JSON.parse(rows[0]!.assessmentsJson) as z.infer<typeof reviewInput>['assessments'];
    const normal=previous.map(v=>({...v,serviceMode:v.serviceMode??'NONE',comment:v.comment??''})).sort((a,b)=>a.occurrenceId.localeCompare(b.occurrenceId));
    if(JSON.stringify(canonical)!==JSON.stringify(normal))throw new ConflictException('Archivace musí zachovat poslední hodnocení.');
   }
   await tx.reportReview.create({data:{id:dto.id,inspectionId:id,revision:dto.expectedRevision+1,state:dto.state,comment:dto.comment,assessmentsJson:JSON.stringify(canonical),actorId:a.id,requestHash:h}});
   if(dto.state==='REVIEWED')for(const item of canonical){
    const o=sources.find(o=>o.id===item.occurrenceId)!;
    const previous=await tx.confirmedFault.findUnique({where:{occurrenceId:o.id}});
    const confirmed=item.serviceMode!=='NONE';
    if(previous?.state==='CLOSED'){
     if(previous.severity!==item.outcome||previous.serviceMode!==item.serviceMode||previous.note!==item.comment)throw new ConflictException('Opravenou závadu nelze změnou hodnocení znovu otevřít.');
     continue;
    }
    if(!previous&&!confirmed)continue;
    if(previous){
     await tx.confirmedFault.update({where:{id:previous.id,version:previous.version},data:{reviewId:dto.id,severity:confirmed?item.outcome:previous.severity,serviceMode:confirmed?item.serviceMode:previous.serviceMode,note:item.comment,state:confirmed?'OPEN':'CANCELLED',version:{increment:1}}});
    }else{
     await tx.confirmedFault.create({data:{inspectionId:id,occurrenceId:o.id,plantId:report.plantId,taskGroupId:o.taskGroupId,reviewId:dto.id,severity:item.outcome,serviceMode:item.serviceMode,note:item.comment}});
    }
    if(confirmed&&item.outcome==='MAJOR'&&(!previous||previous.state==='CANCELLED'||previous.severity!=='MAJOR'))await notify(tx,randomUUID(),report.plantId,'MAJOR_FAULT',dto.id);
   }
   await audit(tx,a,'REPORT_'+dto.state,id,null,{reviewId:dto.id,revision:dto.expectedRevision+1},report.plantId);return {id:dto.id};
  }
  const users=await tx.user.findMany({where:{id:{in:rows.map(r=>r.actorId)}},select:{id:true,displayName:true}});
  return {canReview:canReviewReport(a),items:rows.map(r=>{const {requestHash:_,assessmentsJson,...row}=r;void _;return {...stamp(row),actorName:users.find(u=>u.id===r.actorId)?.displayName??'—',assessments:parse(reviewInput.shape.assessments,JSON.parse(assessmentsJson))};})};
 });
}
export function serviceCases(db:Database,clock:Clock,identity:Identity,input:unknown){
 const q=parse(plantQuery,input);
 return domainTransaction(db,identity,false,async(tx,a)=>{
  const plant=await accessiblePlant(tx,a,q.plantId),groups=await currentGroups(tx,a,plant.id,plant.timeZone,clock.now());
  const rows=await tx.confirmedFault.findMany({where:{plantId:plant.id,state:'OPEN',...(groups?{taskGroupId:{in:groups}}:{})},orderBy:[{createdAt:'asc'},{id:'asc'}]});
  const sources=await tx.taskOccurrence.findMany({where:{id:{in:rows.map(r=>r.occurrenceId)}},include:sourceInclude});
  const reports=await tx.inspection.findMany({where:{id:{in:rows.map(r=>r.inspectionId)}}});
  return rows.map(r=>{const o=sources.find(o=>o.id===r.occurrenceId)!,result=o.inspectionResult;return {...stamp(r),title:o.taskVersion.name,deviceName:o.deviceName,reporterName:reports.find(i=>i.id===r.inspectionId)?.performerName??'—',operatorValue:[result?.deviceReading?.valueHours.toString()??result?.numericValue?.toString(),o.taskVersion.unit,result?.comment].filter(Boolean).join(' · ')||'—',canRepair:canRepairCase(a,r.severity)};});
 });
}
export function submitInspection(db:Database,clock:Clock,identity:Identity,input:unknown){
 const dto=parse(inspectionSubmit,input);
 return domainTransaction(db,identity,true,async(tx,a)=>{
  const plant=await accessiblePlant(tx,a,dto.plantId),groups=await currentGroups(tx,a,plant.id,plant.timeZone,clock.now());
  const canonical={...dto,items:[...dto.items].sort((a,b)=>a.faultId.localeCompare(b.faultId))},h=requestHash(canonical);
  const previous=await tx.serviceInspection.findUnique({where:{id:dto.id}});
  if(previous){
   if(previous.plantId!==plant.id||previous.actorId!==a.id||previous.requestHash!==h)throw new ConflictException();
   // Recheck scope even for an acknowledged replay after an assignment change.
   const saved=await tx.serviceInspectionItem.findMany({where:{serviceInspectionId:previous.id}});
   const faults=await tx.confirmedFault.findMany({where:{id:{in:saved.map(i=>i.faultId)}}});
   if(saved.some(i=>!canRepairCase(a,i.severity))||faults.some(f=>groups&&!groups.includes(f.taskGroupId)))throw new ForbiddenException();
   return {id:previous.id};
  }
  const rows=await tx.confirmedFault.findMany({where:{id:{in:dto.items.map(i=>i.faultId)},plantId:plant.id}});
  for(const item of canonical.items){
   const f=rows.find(f=>f.id===item.faultId);
   if(!f||groups&&!groups.includes(f.taskGroupId))throw new NotFoundException();
   if(!canRepairCase(a,f.severity))throw new ForbiddenException();
   if(f.state!=='OPEN'||f.version!==item.expectedVersion)throw new ConflictException('Závada byla změněna. Obnovte seznam.');
  }
  const user=await tx.user.findUniqueOrThrow({where:{id:a.id}});
  await tx.serviceInspection.create({data:{id:dto.id,plantId:plant.id,actorId:a.id,actorName:user.displayName,requestHash:h}});
  for(const item of canonical.items){
   const f=rows.find(f=>f.id===item.faultId)!;
   await tx.serviceInspectionItem.create({data:{serviceInspectionId:dto.id,faultId:f.id,reviewId:f.reviewId,faultVersion:f.version,severity:f.severity,serviceMode:f.serviceMode,reviewNote:f.note,repaired:item.repaired,note:item.note}});
   await tx.confirmedFault.update({where:{id:f.id,version:f.version},data:{state:item.repaired?'CLOSED':'OPEN',version:{increment:1}}});
  }
  await notify(tx,dto.id,plant.id,'REPAIR_RECORDED',dto.id);
  await audit(tx,a,'SERVICE_INSPECTION_SUBMITTED',dto.id,null,{items:canonical.items},plant.id);return {id:dto.id};
 });
}
export function inspectionHistory(db:Database,clock:Clock,identity:Identity,input:unknown){
 const q=parse(serviceQuery.pick({plantId:true,page:true,inspectionId:true}),input),page=q.page??1;
 return domainTransaction(db,identity,false,async(tx,a)=>{
  const plant=await accessiblePlant(tx,a,q.plantId);if(!canReviewReport(a))throw new ForbiddenException();
  const where={plantId:plant.id,...(q.inspectionId?{id:q.inspectionId}:{})},total=await tx.serviceInspection.count({where});
  const rows=await tx.serviceInspection.findMany({where,orderBy:[{createdAt:'desc'},{id:'desc'}],skip:(page-1)*25,take:25});
  const entries=await tx.serviceInspectionItem.findMany({where:{serviceInspectionId:{in:rows.map(r=>r.id)}}});
  const faults=await tx.confirmedFault.findMany({where:{id:{in:entries.map(e=>e.faultId)}}});
  const sources=await tx.taskOccurrence.findMany({where:{id:{in:faults.map(f=>f.occurrenceId)}},include:{taskVersion:true}});
  void clock;
  return {page,total,items:rows.map(r=>{const {requestHash:_,...row}=r;void _;return {...stamp(row),items:entries.filter(e=>e.serviceInspectionId===r.id).map(e=>{const o=sources.find(o=>o.id===faults.find(f=>f.id===e.faultId)?.occurrenceId);return {...e,title:o?.taskVersion.name??'—',deviceName:o?.deviceName??'—'};})};})};
 });
}
