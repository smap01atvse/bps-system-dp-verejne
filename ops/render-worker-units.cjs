'use strict';
// Generates files for review. Does NOT install units, start jobs or access Azure.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
if (Number(process.versions.node.split('.')[0]) !== 24) throw new Error('Use Node 24');
if (!process.argv[2]) throw new Error('Usage: node ops/render-worker-units.cjs OUTPUT_DIRECTORY');
const root = path.resolve(process.env.BPS_APP_DIR || path.join(__dirname, '..'));
const envFile = path.resolve(process.env.BPS_RUNTIME_ENV || path.join(os.homedir(), '.config/bps/runtime.env'));
const username = os.userInfo().username;
if (username === 'root') throw new Error('Run as the BPS service user, not root');
if (!/^[a-zA-Z0-9_.-]+\$?$/.test(username)) throw new Error('Unsupported system username');
const quote = value => '"' + value.replaceAll('%', '%%').replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"';
const out = path.resolve(process.argv[2]);
fs.mkdirSync(out, { recursive: true, mode: 0o700 });
for (const mode of ['notifications', 'sharepoint']) {
  const name = `bps-${mode}`;
  const service = `[Unit]\nDescription=BPS ${mode} queue\nAfter=network-online.target\nWants=network-online.target\n\n[Service]\nType=oneshot\nUser=${username}\nWorkingDirectory=${quote(root)}\nEnvironment=${quote('BPS_APP_DIR=' + root)}\nEnvironment=${quote('BPS_RUNTIME_ENV=' + envFile)}\nExecStart=${quote(process.execPath)} ${quote(path.join(root, 'ops/pm2-entry.cjs'))} ${mode}\nTimeoutStartSec=15min\nUMask=0077\nNoNewPrivileges=true\nPrivateTmp=true\nMemoryMax=512M\nStandardOutput=journal\nStandardError=journal\n`;
  const timer = `[Unit]\nDescription=Run BPS ${mode} every minute\n\n[Timer]\nOnBootSec=1min\nOnUnitInactiveSec=1min\nUnit=${name}.service\n\n[Install]\nWantedBy=timers.target\n`;
  for (const [suffix, content] of [['service', service], ['timer', timer]]) {
    fs.writeFileSync(path.join(out, `${name}.${suffix}`), content, { mode: 0o600, flag: 'wx' });
  }
}
console.log('Generated four worker unit files; review paths before installation.');
