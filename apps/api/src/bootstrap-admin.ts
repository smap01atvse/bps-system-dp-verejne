import { randomUUID } from 'node:crypto';
import { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { roles } from './roles';
export const bootstrapInput = z.object({ tenantId: z.uuid(), objectId: z.uuid() });
export async function bootstrapAdmin(db: PrismaClient, input: unknown): Promise<string> {
  const identity = bootstrapInput.parse(input);
  return db.$transaction(async tx => {
    // Unique singleton makes simultaneous bootstrap attempts mutually exclusive.
    await tx.bootstrap.create({ data: { id: 1 } });
    if (await tx.user.count() !== 0) throw new Error('Bootstrap requires an empty user store');
    for (const code of roles) await tx.role.upsert({ where: { code }, create: { code }, update: {} });
    const id = randomUUID();
    await tx.user.create({ data: { id, tenantId:identity.tenantId,objectId:identity.objectId, roleCode: 'ADMIN' } });
    await tx.auditEvent.create({ data: { action: 'INITIAL_ADMIN_CREATED', entityId: id, actor: 'deployment-cli' } });
    return id;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
