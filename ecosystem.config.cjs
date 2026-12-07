// This config starts the API only. Nginx serves apps/web/dist.
const path = require('node:path');
const os = require('node:os');
const appRoot = path.resolve(process.env.BPS_APP_DIR || __dirname);
const runtimeEnv = path.resolve(process.env.BPS_RUNTIME_ENV || path.join(os.homedir(), '.config/bps/runtime.env'));
module.exports = {
  apps: [{
    name: 'bps-api',
    cwd: appRoot,
    script: path.join(appRoot, 'ops/pm2-entry.cjs'),
    args: ['api'],
    interpreter: process.env.BPS_NODE_BIN || process.execPath,
    exec_mode: 'fork',
    instances: 1,
    watch: false,
    filter_env: ['DATABASE_URL', 'SHADOW_DATABASE_URL', 'MAIL_', 'SP_', 'ENTRA_'],
    autorestart: true,
    min_uptime: '10s',
    max_restarts: 20,
    restart_delay: 5000,
    max_memory_restart: '768M',
    kill_timeout: 25000,
    time: true,
    merge_logs: true,
    env: {
      NODE_ENV: 'production',
      BPS_APP_DIR: appRoot,
      BPS_RUNTIME_ENV: runtimeEnv,
    },
    // Logs use PM2's standard ~/.pm2/logs directory.
  }],
};
