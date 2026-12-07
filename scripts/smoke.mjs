import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const api = spawn(process.execPath, ['apps/api/dist/src/main.js'], { env: { ...process.env, NODE_ENV: 'test', PORT: '3197', DATABASE_URL: 'sqlserver://127.0.0.1:1;database=bps_test;encrypt=true;trustServerCertificate=true;connectTimeout=2' }, stdio: 'ignore' });
const web = spawn(process.execPath, ['../../node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5197', '--strictPort'], { cwd: 'apps/web', env: { ...process.env, BPS_API_PROXY_TARGET: 'http://127.0.0.1:3197' }, stdio: 'ignore' });
try {
  let live;
  for (let i = 0; i < 80; i++) {
    if (web.exitCode !== null || api.exitCode !== null) throw new Error('Smoke process exited before readiness');
    try { live = await fetch('http://127.0.0.1:5197/api/health/live', { signal: AbortSignal.timeout(1000) }); if (live.ok) break; } catch { /* bounded startup wait */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.equal(live?.status, 200);
  assert.equal((await live.json()).status, 'ok');
  const html = await fetch('http://127.0.0.1:5197/');
  assert.equal(html.status, 200);
  assert.match(await html.text(), /Kontroly BPS/);
  const ready = await fetch('http://127.0.0.1:5197/api/health/ready', { signal: AbortSignal.timeout(15000) });
  assert.equal(ready.status, 503);
  const result = { webHtml: 200, webProxyToApiLive: 200, unavailableSqlReadiness: 503, sqlIntegration: 'not run' };
  const evidenceDir = process.env.BPS_VERIFICATION_DIR ?? 'docs/verification/i1-02-04';
  mkdirSync(evidenceDir, { recursive: true });
  writeFileSync(`${evidenceDir}/smoke.json`, JSON.stringify(result, null, 2) + '\n');
  console.log(result);
} finally { web.kill(); api.kill(); }
