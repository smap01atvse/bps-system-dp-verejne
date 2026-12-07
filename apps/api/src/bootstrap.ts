import { PrismaClient } from '@prisma/client';
import { bootstrapAdmin } from './bootstrap-admin';
import { parseConfig } from './config';
async function main(): Promise<void> {
  parseConfig(process.env);
  const db = new PrismaClient();
  try {
    await bootstrapAdmin(db, { tenantId: process.env.BOOTSTRAP_TENANT_ID, objectId: process.env.BOOTSTRAP_OBJECT_ID });
    console.log('Initial administrator created.');
  } finally { await db.$disconnect(); }
}
void main().catch(() => { console.error('Bootstrap refused or failed. Check input, connectivity and existing bootstrap state.'); process.exitCode = 1; });
