import {createServer} from 'node:http';
import {readFileSync,readdirSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,relative,sep} from 'node:path';
import {gzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
import {project,requireProject,stats} from './common.mjs';
const {chromium}=requireProject('playwright');
const bundle=resolve(process.env.BPS_PERF_BUNDLE??'performance-ui-bundle'),out=resolve(process.env.BPS_PERF_OUTPUT??'performance-results/ui'),runs=Number(process.env.REPEATS??20);
mkdirSync(out,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.jpg':'image/jpeg','.png':'image/png','.json':'application/json'};
const files=new Map();
function scan(dir){for(const name of readdirSync(dir)){const p=resolve(dir,name);if(statSync(p).isDirectory())scan(p);else{const body=readFileSync(p);files.set('/'+relative(bundle,p).split(sep).join('/'),{body,gzip:gzipSync(body),type:types[extname(p)]??'application/octet-stream'})}}}
scan(bundle);
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname,item=files.get(path==='/'?'/index.html':decodeURIComponent(path));if(!item){res.writeHead(404);res.end();return}const gz=(req.headers['accept-encoding']??'').includes('gzip');res.writeHead(200,{'Content-Type':item.type,'Cache-Control':'no-store',...(gz?{'Content-Encoding':'gzip'}:{})});res.end(gz?item.gzip:item.body)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_PATH,headless:true});const samples=[],errors=[];
const profiles=[{name:'workflow-1task-cpu1',scenario:'workflow',cpu:1,tasks:1},{name:'workflow-1task-cpu4',scenario:'workflow',cpu:4,tasks:1},{name:'administration-7tasks-cpu1',scenario:'admin',cpu:1,tasks:7},{name:'plan-200tasks-cpu1',scenario:'plan',cpu:1,tasks:200},{name:'plan-1000tasks-cpu1',scenario:'plan',cpu:1,tasks:1000}];
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function timed(p,action,ready){const t=performance.now();await action();await ready();await raf(p);return performance.now()-t}
try{
 for(const profile of profiles){
  for(let repetition=-2;repetition<runs;repetition++){
   const context=await browser.newContext({viewport:{width:1024,height:768},serviceWorkers:'block',locale:'cs-CZ'});const page=await context.newPage();const client=await context.newCDPSession(page);await client.send('Network.enable');await client.send('Network.setCacheDisabled',{cacheDisabled:true});await client.send('Network.emulateNetworkConditions',{offline:false,latency:20,downloadThroughput:1250000,uploadThroughput:250000});await client.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
   page.on('pageerror',e=>errors.push({profile:profile.name,repetition,error:e.message}));
   await page.addInitScript(()=>{window.__perf={lcp:null,cls:0,longTasks:[]};new PerformanceObserver(l=>{for(const e of l.getEntries())window.__perf.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__perf.cls+=e.value}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())window.__perf.longTasks.push(e.duration)}).observe({type:'longtask',buffered:true})});
   const url=profile.scenario==='workflow'?'/':profile.scenario==='admin'?'/?role=ADMIN&gallery=1':`/?role=OPERATOR&gallery=1&perfTasks=${profile.tasks}`;
   const start=performance.now();await page.goto(base+url,{waitUntil:'load'});
   const selector=profile.scenario==='admin'?'.tasks-table tbody tr':'.task-row';await page.locator(selector).first().waitFor({state:'visible',timeout:15000});await page.evaluate(()=>document.fonts.ready);await raf(page);const loadReadyMs=performance.now()-start;
   const loadMetrics=await page.evaluate(()=>({lcpMs:window.__perf.lcp,cls:window.__perf.cls,longTaskCount:window.__perf.longTasks.length,longTaskTotalMs:window.__perf.longTasks.reduce((a,b)=>a+b,0),domNodes:document.querySelectorAll('*').length,resourceTransferBytes:performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0),resourceRequests:performance.getEntriesByType('resource').length}));
   const actions={};
   if(profile.scenario==='admin'){
    actions.reportsMs=await timed(page,()=>page.getByRole('button',{name:'Reporty',exact:true}).click(),()=>page.locator('.reports-table tbody tr').first().waitFor());
    actions.reportDetailMs=await timed(page,()=>page.getByRole('button',{name:'Detail inspekce',exact:true}).click(),()=>page.locator('.report-detail-table tbody tr').first().waitFor());
   }else{
    actions.openControlMs=await timed(page,()=>page.locator('.task-row').first().click(),()=>page.getByRole('radio',{name:'Informace',exact:true}).waitFor());
    if(profile.scenario==='workflow'){
     await page.getByRole('radio',{name:'Informace',exact:true}).check();await page.getByLabel('Komentář (povinný)').fill('Syntetický výkonový test.');
     actions.saveResultMs=await timed(page,()=>page.getByRole('button',{name:'Uložit koncept výsledku'}).click(),()=>page.locator('.plan-complete').waitFor());
    }
   }
   const sample={profile:profile.name,repetition,warmup:repetition<0,scenario:profile.scenario,syntheticTasks:profile.tasks,cpuSlowdown:profile.cpu,loadReadyMs,...actions,...loadMetrics};
   if(repetition>=0)samples.push(sample);
   await context.close();
   if(repetition===runs-1)console.log(profile.name+' done');
   writeFileSync(resolve(out,'ui-raw.json'),JSON.stringify({network:{latencyMs:20,downloadBytesPerSecond:1250000,uploadBytesPerSecond:250000},viewport:{width:1024,height:768},warmupsPerProfile:2,measuredRunsPerProfile:runs,browser:browser.version(),api:'replaced with deterministic synthetic fixture; no SQL or Entra',samples,errors},null,2));
  }
 }
 const summary=profiles.map(p=>{const s=samples.filter(x=>x.profile===p.name);return {profile:p.name,runs:s.length,metrics:Object.fromEntries(['loadReadyMs','openControlMs','saveResultMs','reportsMs','reportDetailMs','lcpMs','cls','longTaskTotalMs','domNodes'].filter(k=>s.some(x=>Number.isFinite(x[k]))).map(k=>[k,stats(s.map(x=>x[k]).filter(Number.isFinite))]))}});
 writeFileSync(resolve(out,'ui-summary.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary));if(errors.length)process.exitCode=1;
}finally{await browser.close();await new Promise(r=>server.close(r))}
