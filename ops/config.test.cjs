'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, readdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
test('ecosystem runs a single forked API with an explicit interpreter and no bundled credentials', () => {
  const app = require('../ecosystem.config.cjs').apps[0];
  assert.equal(app.name, 'bps-api');
  assert.equal(app.instances, 1);
  assert.equal(app.exec_mode, 'fork');
  assert.equal(app.watch, false);
  assert.ok(path.isAbsolute(app.interpreter));
  assert.equal(app.env.DATABASE_URL, undefined);
  assert.ok(app.script.endsWith('ops/pm2-entry.cjs'));
});
test('launcher uses selected env file over an inherited database URL without accessing a database', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bps-pm2-check-'));
  try {
    mkdirSync(path.join(dir, 'apps/api/dist/src'), { recursive: true });
    writeFileSync(path.join(dir, 'runtime.env'), 'DATABASE_URL=sqlserver://TEST_ONLY\nPORT=3400\n');
    writeFileSync(path.join(dir, 'apps/api/dist/src/main.js'), 'console.log(JSON.stringify({database:process.env.DATABASE_URL,port:process.env.PORT,nodeEnv:process.env.NODE_ENV,bind:process.env.API_BIND}));');
    const result = spawnSync(process.execPath, [path.join(root, 'ops/pm2-entry.cjs'), 'api'], { encoding: 'utf8', env: { ...process.env, BPS_APP_DIR: dir, BPS_RUNTIME_ENV: path.join(dir,'runtime.env'), DATABASE_URL: 'WRONG_INHERITED_DB' } });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), {database:'sqlserver://TEST_ONLY',port:'3400',nodeEnv:'production',bind:'127.0.0.1'});
    writeFileSync(path.join(dir, 'runtime.env'), 'PORT=3400\n');
    const missing = spawnSync(process.execPath, [path.join(root, 'ops/pm2-entry.cjs'), 'api'], { encoding:'utf8', env:{...process.env,BPS_APP_DIR:dir,BPS_RUNTIME_ENV:path.join(dir,'runtime.env'),DATABASE_URL:'WRONG_INHERITED_DB'} });
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /DATABASE_URL_MISSING_IN_RUNTIME_FILE/);
    assert.ok(!missing.stderr.includes('WRONG_INHERITED_DB'));
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
test('timer renderer creates two non-overlapping oneshot jobs without installing them', () => {
  const dir=mkdtempSync(path.join(tmpdir(),'bps-worker-units-'));
  try {
    const result=spawnSync(process.execPath,[path.join(root,'ops/render-worker-units.cjs'),dir],{encoding:'utf8'});
    assert.equal(result.status,0,result.stderr);
    assert.equal(readdirSync(dir).length,4);
    const unit=readFileSync(path.join(dir,'bps-notifications.service'),'utf8');
    assert.match(unit,/Type=oneshot/);
    assert.match(unit,/pm2-entry.cjs/);
    assert.match(readFileSync(path.join(dir,'bps-notifications.timer'),'utf8'),/OnUnitInactiveSec=1min/);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
