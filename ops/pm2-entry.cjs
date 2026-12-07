'use strict';
// Load the selected runtime file inside the app, not into the PM2 config/dump.
// Values from this file override accidentally inherited test DATABASE_URL etc.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { parseEnv } = require('node:util');
const { pathToFileURL } = require('node:url');
let stage = 'NODE_VERSION';
async function main() {
  if (Number(process.versions.node.split('.')[0]) !== 24) throw new Error('NODE_24_REQUIRED');
  const root = path.resolve(process.env.BPS_APP_DIR || path.join(__dirname, '..'));
  const envFile = path.resolve(process.env.BPS_RUNTIME_ENV || path.join(os.homedir(), '.config/bps/runtime.env'));
  stage = 'RUNTIME_ENV';
  const configured = parseEnv(fs.readFileSync(envFile, 'utf8'));
  // Require DATABASE_URL in the selected file; never silently reuse a shell value.
  if (!configured.DATABASE_URL) throw new Error('DATABASE_URL_MISSING_IN_RUNTIME_FILE');
  Object.assign(process.env, configured);
  process.env.NODE_ENV = 'production';
  process.env.API_BIND = '127.0.0.1';
  stage = 'ENTRYPOINT';
  const entrypoints = {
    api: 'apps/api/dist/src/main.js',
    notifications: 'apps/api/dist/src/service/dispatch.js',
    sharepoint: 'apps/api/dist/src/reporting/dispatch.js',
    preflight: 'scripts/production-check.mjs',
  };
  const relative = entrypoints[process.argv[2] || 'api'];
  if (!relative) throw new Error('UNKNOWN_ENTRYPOINT');
  const entry = path.join(root, relative);
  fs.accessSync(entry, fs.constants.R_OK);
  process.chdir(root);
  stage = 'APPLICATION_START';
  await import(pathToFileURL(entry).href);
}
main().catch((error) => {
  const allowed = new Set(['NODE_24_REQUIRED', 'DATABASE_URL_MISSING_IN_RUNTIME_FILE', 'UNKNOWN_ENTRYPOINT']);
  const code = error && allowed.has(error.message) ? error.message : 'BPS_LAUNCH_FAILED';
  console.error(JSON.stringify({ event: 'bps_launch_failed', stage, code }));
  process.exitCode = 1;
});
