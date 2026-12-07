import {resolve} from 'node:path';
const project=resolve(process.env.BPS_PROJECT??'.'),root=resolve(project,'tests/browser-visual');
export default {
 root,publicDir:resolve(project,'apps/web/public'),envDir:root,
 plugins:[{name:'performance-fixture',enforce:'pre',resolveId(id){if(id.endsWith('/api/auth')||id==='./auth')return resolve(root,'auth.ts')},transform(code,id){
  if(!id.endsWith('/gallery-api.ts'))return;
  const marker='function execution(groupIndex: number)';
  if(!code.includes(marker))throw Error('Unsupported gallery fixture version');
  return code.replace(marker,`const perfCount = Number(new URLSearchParams(location.search).get('perfTasks') ?? tasks.length);
if (!Number.isInteger(perfCount) || perfCount < 7 || perfCount > 1000) throw new Error('Unsupported performance size');
while(tasks.length < perfCount) { const i = tasks.length; const source = tasks[i % 7]!; const taskId = 'perf-task-' + i; tasks.push({...source,id:taskId,currentVersion:{...source.currentVersion!,taskId,name:'Syntetická kontrola '+i},latestVersion:{...source.latestVersion!,taskId,name:'Syntetická kontrola '+i}}); }
function execution(groupIndex: number)`).replace('definitions[index]![5]','definitions[index % definitions.length]![5]');
 }}],esbuild:{jsx:'automatic'},build:{outDir:resolve(process.env.BPS_PERF_BUNDLE??'performance-ui-bundle'),emptyOutDir:true},
};
