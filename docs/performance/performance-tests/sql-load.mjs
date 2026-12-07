// Run only against the existing disposable bps_test. This never resets or deletes a database.
import {randomUUID,createHash} from 'node:crypto';
import os from 'node:os';
import {performance,monitorEventLoopDelay} from 'node:perf_hooks';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {project,requireProject,stats} from './common.mjs';
import {databaseDiagnostics} from './diagnostics.mjs';
if(process.env.BPS_PERF_CONFIRM!=='isolated-sql')throw Error('Set BPS_PERF_CONFIRM=isolated-sql for disposable bps_test only');
const {assertTestDatabase}=await import(pathToFileURL(resolve(project,'scripts/sql-url.mjs')));
assertTestDatabase(process.env.DATABASE_URL??'');
requireProject('reflect-metadata');
const {Test}=requireProject('@nestjs/testing'),{SignJWT,createLocalJWKSet,exportJWK,generateKeyPair}=requireProject('jose');
const {AppModule}=requireProject(resolve(project,'apps/api/dist/src/app.js'));
const {Database}=requireProject(resolve(project,'apps/api/dist/src/database.js'));
const {Clock}=requireProject(resolve(project,'apps/api/dist/src/clock.js'));
const {TokenVerifier,verifyAccessToken}=requireProject(resolve(project,'apps/api/dist/src/auth.js'));
const {configureHttp}=requireProject(resolve(project,'apps/api/dist/src/http.js'));
const {requestContext}=requireProject(resolve(project,'apps/api/dist/src/request-context.js'));
const vus=(process.env.VUS??'1,5,10,20').split(',').map(Number),seconds=Number(process.env.SECONDS??30),think=Number(process.env.THINK_MS??500),tasksPerUser=Number(process.env.TASKS_PER_USER??10);
if(vus.some(n=>!Number.isInteger(n)||n<1||n>20)||seconds<5||seconds>120||think<100||think>5000||!Number.isInteger(tasksPerUser)||tasksPerUser<1||tasksPerUser>50)throw Error('Workload limits exceeded');
const out=resolve(process.env.BPS_PERF_OUTPUT??'performance-results/sql');mkdirSync(out,{recursive:true});
const db=new Database();let app;const samples=[],stages=[],diagnostics=[];let plant;
const diagnosticDb=db.$extends(databaseDiagnostics(diagnostics,()=>requestContext.getStore()?.requestId));
try{
 const selected=await db.$queryRaw`SELECT DB_NAME() AS name`;
 if(selected[0]?.name?.toLowerCase()!=='bps_test')throw Error('Actual selected database must be bps_test');
 if(await db.role.count()!==5)throw Error('Apply all I4 migrations first');
 let sqlEnvironment={metadata:'unavailable'};
 try { const rows=await db.$queryRaw`SELECT CAST(SERVERPROPERTY('ProductVersion') AS nvarchar(128)) AS productVersion, CAST(SERVERPROPERTY('Edition') AS nvarchar(128)) AS edition, is_read_committed_snapshot_on AS readCommittedSnapshotOn, snapshot_isolation_state AS snapshotIsolationState FROM sys.databases WHERE database_id=DB_ID()`; sqlEnvironment=rows[0]??sqlEnvironment; } catch { /* Optional metadata does not change the workload. */ }

 const config={tenantId:randomUUID(),audience:randomUUID(),clientId:randomUUID(),scope:'access_as_user'};
 const keys=await generateKeyPair('RS256'),resolver=createLocalJWKSet({keys:[{...await exportJWK(keys.publicKey),kid:'perf',alg:'RS256'}]});
 async function token(oid){const now=Math.floor(Date.now()/1000);return new SignJWT({tid:config.tenantId,oid,ver:'2.0',azp:config.clientId,scp:config.scope}).setProtectedHeader({alg:'RS256',kid:'perf'}).setIssuer(`https://login.microsoftonline.com/${config.tenantId}/v2.0`).setAudience(config.audience).setIssuedAt(now).setNotBefore(now-1).setExpirationTime(now+7200).sign(keys.privateKey)}
 const admin=await db.user.create({data:{tenantId:config.tenantId,objectId:randomUUID(),roleCode:'ADMIN',displayName:'Výkonový test – správce'}}),adminToken=await token(admin.objectId);
 const today=new Date().toISOString().slice(0,10),day=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);let now=new Date(today+'T12:00:00Z');
 const module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider(Database).useValue(diagnosticDb).overrideProvider(Clock).useValue({now:()=>now}).overrideProvider(TokenVerifier).useValue({verify:v=>verifyAccessToken(v,config,resolver)}).compile();
 app=module.createNestApplication({logger:false,bodyParser:false});configureHttp(app,entry=>{if(entry?.event==='exception')diagnostics.push(entry)});await app.listen(0,'127.0.0.1');const base=(await app.getUrl())+'/api';
 async function request(jwt,method,path,body,kind,stage){
  const t=performance.now();let status=0,bytes=0,requestId;
  try{const response=await fetch(base+path,{method,headers:{authorization:'Bearer '+jwt,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});status=response.status;requestId=response.headers.get('x-request-id')??undefined;const text=await response.text();bytes=Buffer.byteLength(text);if(!response.ok)throw Error(`HTTP ${status} in ${kind}`);return JSON.parse(text)}
  finally{if(stage!==undefined)samples.push({stage,kind,requestId,ms:performance.now()-t,status,bytes,success:status>=200&&status<300})}
 }
 const post=(path,b)=>request(adminToken,'POST',path,b,'setup');
 plant=await post('/plants',{code:'PF'+randomUUID().replaceAll('-','').slice(0,8),name:'Syntetická BPS – výkonový test',timeZone:'UTC'});
 const actors=[];
 for(let i=0;i<Math.max(...vus);i++){
  const u=await post('/users',{objectId:randomUUID(),displayName:`Výkonový operátor ${i+1}`,roleCode:'OPERATOR',plantIds:[plant.id]});
  const device=await post('/devices',{plantId:plant.id,code:'D'+i,name:'Výkonové zařízení '+i,locationId:null});
  const group=await post('/task-groups',{plantId:plant.id,code:'G'+i,name:'Výkonový okruh '+i});
  for(let j=0;j<tasksPerUser;j++)await post('/tasks',{plantId:plant.id,taskGroupId:group.id,deviceId:device.id,definition:{effectiveFromDate:day,enabled:true,name:`Výkonová kontrola ${i}-${j}`,instructions:'Syntetická data',required:true,valueKind:'NONE',unit:null,scale:null,scheduleKind:'RECURRING',intervalUnit:'DAY',intervalCount:1,anchorDate:day}});
  await request(adminToken,'PUT',`/task-groups/${group.id}/assignment-range`,{performerId:u.id,fromDate:day,toDate:null,reason:'Výkonové ověření na izolované DB',expectedGroupVersion:1},'setup');
  actors.push({jwt:await token(u.objectId),groupId:group.id,device});
 }
 now=new Date(day+'T12:00:00Z');
 for(const a of actors){a.execution=await request(a.jwt,'POST',`/task-groups/${a.groupId}/executions/start`,{},'setup');await request(a.jwt,'POST',`/executions/${a.execution.id}/device-verifications`,{deviceId:a.device.id,code:a.device.qrIdentifier},'setup')}
 async function iteration(a,stage){await request(a.jwt,'GET',`/plants/${plant.id}/plan`,undefined,'daily-plan',stage);const e=await request(a.jwt,'GET',`/executions/${a.execution.id}`,undefined,'execution-detail',stage);const result=await request(a.jwt,'PATCH',`/executions/${e.id}/results`,{expectedVersion:e.version,items:[{occurrenceId:e.items[0].occurrenceId,outcome:'OK',comment:null,numericValue:null}]},'save-result',stage);if(result.summary.documented<1)throw Error('Saved result absent')}
 for(const a of actors)await iteration(a,undefined);
 for(const users of vus){console.log(`Measuring ${users} users for ${seconds}s`);const loop=monitorEventLoopDelay({resolution:10});loop.enable();const start=performance.now(),deadline=start+seconds*1000;let failures=0;const cpu=process.cpuUsage();
  await Promise.all(actors.slice(0,users).map(async a=>{while(performance.now()<deadline){try{await iteration(a,users)}catch{failures++;break}await new Promise(r=>setTimeout(r,think))}}));
  loop.disable();const elapsed=(performance.now()-start)/1000,data=samples.filter(x=>x.stage===users),usage=process.cpuUsage(cpu);
  stages.push({users,durationSeconds:elapsed,thinkMs:think,requests:data.length,requestsPerSecond:data.length/elapsed,failedIterations:failures,failedRequests:data.filter(x=>!x.success).length,statisticsMs:stats(data.map(x=>x.ms)),operations:Object.fromEntries(['daily-plan','execution-detail','save-result'].map(kind=>[kind,stats(data.filter(x=>x.kind===kind).map(x=>x.ms))])),combinedApiAndGeneratorCpuMs:(usage.user+usage.system)/1000,eventLoopP95Ms:loop.percentile(95)/1e6,combinedApiAndGeneratorRssMiB:process.memoryUsage().rss/1048576});
  writeFileSync(resolve(out,'sql-load-diagnostic.json'),JSON.stringify({testVersion:'sql-perf-diagnostics-2',writtenAtUtc:new Date().toISOString(),diagnostics,sqlEnvironment,environment:{node:process.version,platform:os.platform()+' '+os.release(),cpuModel:os.cpus()[0]?.model,availableParallelism:os.availableParallelism(),hostMemoryMiB:os.totalmem()/1048576,lockSha256:createHash('sha256').update(readFileSync(resolve(project,'package-lock.json'))).digest('hex'),generatorSharesApiProcess:true},plantId:plant.id,syntheticUsers:actors.length,tasksPerUser,model:'closed, fixed users, sequential read-read-write, think time',authentication:'production JWT validation, synthetic local RSA issuer; company Entra not measured',httpLogging:'exception metadata only, SQL/query arguments and credentials omitted',stages,samples},null,2));
 }
 console.log('Finished. Synthetic plant retained in bps_test: '+plant.id);if(stages.some(s=>s.failedRequests||s.failedIterations))process.exitCode=1;
}catch(e){const detail=e instanceof Error&&/^HTTP [0-9]{3} in [a-z-]+$/.test(e.message)?e.message:(typeof e?.code==='string'&&/^P[0-9]{4}$/.test(e.code)?e.code:(e?.name??'UnknownError'));console.error('SQL performance test failed: '+detail+'. Check SQL connection, migrations and bps_test permissions.');process.exitCode=1}
finally{await app?.close();await db.$disconnect()}
