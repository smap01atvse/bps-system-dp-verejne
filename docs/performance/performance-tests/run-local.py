#!/usr/bin/env python3
"""Sequential, reproducible local CPU/UI measurements. Requires Node 24 and project dependencies."""
import argparse,subprocess,os,json,platform,hashlib,time,sys
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--project',required=True);p.add_argument('--output',default='performance-results');p.add_argument('--chromium');a=p.parse_args();root=Path(a.project).resolve();out=Path(a.output).resolve();kit=Path(__file__).resolve().parent;out.mkdir(parents=True,exist_ok=True)
if not (root/'node_modules').exists():raise SystemExit('Run npm ci and npm run db:generate in the project first.')
env=os.environ.copy();env.update(BPS_PROJECT=str(root),BPS_PERF_BUNDLE=str(out/'ui-bundle'))
if a.chromium:env['PLAYWRIGHT_CHROMIUM_PATH']=str(Path(a.chromium).resolve())
start=time.time();info={'startedAtUtc':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'platform':platform.platform(),'python':sys.version,'projectLockSha256':hashlib.sha256((root/'package-lock.json').read_bytes()).hexdigest(),'node':subprocess.check_output(['node','--version'],text=True).strip(),'processesRunSequentially':True}
(out/'environment.json').write_text(json.dumps(info,indent=2))
def run(cmd,name,env=env,cwd=None,timeout=300):
 print(name,flush=True)
 with (out/(name+'.log')).open('w') as f:z=subprocess.run(cmd,cwd=cwd,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=timeout)
 if z.returncode:raise SystemExit(f'{name} failed; see {out/(name+".log")}')
run(['npm','run','build'],'application-build',cwd=root)
run(['node',str(root/'node_modules/vite/bin/vite.js'),'build','--config',str(kit/'vite.config.mjs')],'fixture-build',cwd=root)
run(['node',str(kit/'ui-benchmark.mjs')],'ui-benchmark',dict(env,BPS_PERF_OUTPUT=str(out/'ui'),REPEATS='20'),timeout=600)
for mode in ['DETAIL','MATRIX']:
 for n in [100,1000,5000,20000]:
  run(['node','--expose-gc',str(kit/'export-benchmark.mjs')],f'export-{mode}-{n}-31',dict(env,BPS_PERF_OUTPUT=str(out/'exports'),MODE=mode,ROWS=str(n),DAYS='31',REPEATS='20',SAVE_SAMPLE='1'))
run(['node','--expose-gc',str(kit/'export-benchmark.mjs')],'export-MATRIX-20000-365',dict(env,BPS_PERF_OUTPUT=str(out/'exports'),MODE='MATRIX',ROWS='20000',DAYS='365',REPEATS='20',SAVE_SAMPLE='1'))
for n in [100,1000,5000,20000]:run(['node','--expose-gc',str(kit/'aggregation-benchmark.mjs')],f'aggregation-{n}',dict(env,BPS_PERF_OUTPUT=str(out/'aggregation'),ROWS=str(n),REPEATS='10'))
info['elapsedSeconds']=time.time()-start;info['completed']=True;(out/'environment.json').write_text(json.dumps(info,indent=2));print('Results: '+str(out))
