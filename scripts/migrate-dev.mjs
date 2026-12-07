import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
if (existsSync('.env')) process.loadEnvFile('.env');
const databaseName = url => /;database=([^;]+)/i.exec(url ?? '')?.[1]?.toLowerCase();
const main = databaseName(process.env.DATABASE_URL);
const shadow = databaseName(process.env.SHADOW_DATABASE_URL);
if (process.env.NODE_ENV !== 'development' || !main || !shadow || main === shadow || !shadow.includes('shadow')) {
  console.error('migrate dev requires development mode and a distinctly named disposable shadow database.');
  process.exit(1);
}
const result = spawnSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'dev', ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(result.status ?? 1);
