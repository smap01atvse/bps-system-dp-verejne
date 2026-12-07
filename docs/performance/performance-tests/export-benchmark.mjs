import {performance} from 'node:perf_hooks';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {project,requireProject,stats} from './common.mjs';
const {reportWorkbook}=requireProject(resolve(project,'apps/api/dist/src/reporting/workbook.js'));
const n=Number(process.env.ROWS??1000),mode=process.env.MODE??'DETAIL',days=Number(process.env.DAYS??31),repeats=Number(process.env.REPEATS??10);
const tasks=Math.min(200,n),start=Date.parse('2026-07-14'),date=i=>new Date(start+i*86400000).toISOString().slice(0,10);
const rows=Array.from({length:n},(_,i)=>({occurrenceId:`occurrence-${i}`,taskId:`task-${i%tasks}`,date:date(Math.floor(i/tasks)%days),group:`Okruh ${i%5}`,device:`Zařízení ${i%20}`,task:`Pravidelná kontrola ${i%tasks}`,outcome:['OK','MINOR','MAJOR','INFO'][i%4],value:String(1000+i%100),unit:'h',comment:'Syntetický záznam výkonového testu',performer:`Testovací operátor ${i%20}`,reportId:`report-${Math.floor(i/tasks)}`,completedAt:date(Math.floor(i/tasks)%days)+'T08:30:00Z',assessment:'',serviceMode:''}));
const meta={plantName:'Testovací BPS',timeZone:'Europe/Prague',from:date(0),to:date(days-1),createdAt:'2026-12-06T00:00:00Z',mode};
for(let i=0;i<2;i++)reportWorkbook(meta,rows,[]);
const baseline=process.memoryUsage().rss,times=[],cpus=[],sizes=[];let last;
for(let i=0;i<repeats;i++){
 last=undefined;global.gc?.();const cpu=process.cpuUsage(),t=performance.now();last=reportWorkbook(meta,rows,[]);times.push(performance.now()-t);const used=process.cpuUsage(cpu);cpus.push((used.user+used.system)/1000);sizes.push(last.length);
}
const result={scenario:'export-cpu-only',rows:n,distinctTasks:tasks,days,mode,warmups:2,statisticsMs:stats(times),samplesMs:times,cpuMs:cpus,bytes:sizes[0],underServiceSizeLimit:sizes.every(v=>v<=4*1024*1024),baselineRssMiB:baseline/1048576,processPeakRssMiB:process.resourceUsage().maxRSS/1024,sqlIncluded:false};
const out=resolve(process.env.BPS_PERF_OUTPUT??'performance-results');mkdirSync(out,{recursive:true});writeFileSync(resolve(out,`export-${mode}-${n}-${days}.json`),JSON.stringify(result,null,2));
if(process.env.SAVE_SAMPLE==='1')writeFileSync(resolve(out,`export-${mode}-${n}-${days}.xlsx`),last);
console.log(JSON.stringify({mode,n,days,p95Ms:result.statisticsMs.p95,rssMiB:result.processPeakRssMiB,bytes:result.bytes}));
