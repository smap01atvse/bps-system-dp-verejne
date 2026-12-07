import { resolve } from 'node:path';
import { createRequire } from 'node:module';
export const project=resolve(process.env.BPS_PROJECT??process.argv[2]??'.');
export const requireProject=createRequire(resolve(project,'package.json'));
export const percentile=(xs,p)=>{const a=[...xs].sort((a,b)=>a-b);return a.length?a[Math.max(0,Math.ceil(p*a.length)-1)]:null};
export const stats=xs=>({n:xs.length,min:Math.min(...xs),p50:percentile(xs,.5),p95:percentile(xs,.95),max:Math.max(...xs)});
