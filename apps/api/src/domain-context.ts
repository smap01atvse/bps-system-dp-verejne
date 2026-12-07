import { requestContext } from "./request-context";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { Database } from "./database";
import { Actor } from "./policy";
import { Identity } from "./auth";
import { serializable } from "./transaction";
export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const r = schema.safeParse(input);
  if (!r.success) throw new BadRequestException("Invalid input");
  return r.data;
}
export async function actorFor(
  tx: Prisma.TransactionClient,
  identity: Identity,
): Promise<Actor> {
  const user = await tx.user.findUnique({
    where: {
      tenantId_objectId: { tenantId: identity.tenantId, objectId: identity.objectId },
    },
    include: {
      userPlants: { where: { active: true, plant: { active: true } } },
    },
  });
  if (!user?.active) throw new ForbiddenException();
  return {
    id: user.id,
    roleCode: user.roleCode,
    plantIds: user.userPlants.map((p) => p.plantId),
  };
}
export async function audit(
  tx: Prisma.TransactionClient,
  actor: Actor,
  action: string,
  entityId: string,
  before: unknown,
  after: unknown,
  plantId?: string,
) {
  await tx.auditEvent.create({
    data: {
      actor: actor.id,
      requestId: requestContext.getStore()?.requestId,
      action,
      entityId,
      plantId,
      beforeJson: JSON.stringify(before),
      afterJson: JSON.stringify(after),
    },
  });
}
export async function accessiblePlant(
  tx: Prisma.TransactionClient,
  actor: Actor,
  id: string,
) {
  if (actor.roleCode !== "ADMIN" && !actor.plantIds.includes(id))
    throw new NotFoundException();
  const plant = await tx.plant.findUnique({ where: { id } });
  if (!plant?.active) throw new NotFoundException();
  return plant;
}
/** Mutations share the established rights lock before any group/execution locks. */
export async function domainTransaction<T>(
  db: Database,
  identity: Identity,
  write: boolean,
  fn: (tx: Prisma.TransactionClient, actor: Actor) => Promise<T>,
  timeoutMs=5000,
) {
  try {
    return await serializable(db, async (tx) => {
      if (write)
        await tx.$queryRaw`SELECT id FROM dbo.Bootstrap WITH (UPDLOCK,HOLDLOCK) WHERE id=1`;
      return fn(tx, await actorFor(tx, identity));
    },timeoutMs);
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      ["P2002", "P2003", "P2025", "P2034"].includes(e.code)
    )
      throw new ConflictException("Conflict; reload and retry");
    throw e;
  }
}
