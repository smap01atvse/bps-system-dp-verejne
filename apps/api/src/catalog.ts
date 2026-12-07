import {
  Body,
  Controller,
  Get,
  Injectable,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Database } from "./database";
import { AuthRequest, Identity } from "./auth";
import { actorFor, audit, parse } from "./domain-context";
import { Actor } from "./policy";
import { serializable } from "./transaction";
import {
  idSchema,
  deviceInput,
  deviceUpdate,
  groupInput,
  groupUpdate,
  assignmentInput,
} from "./contracts";
import { businessDate, replaceRange } from "./assignment-range";
export function requireCatalogRole(actor: Actor) {
  if (!["ADMIN", "SUPERVISOR"].includes(actor.roleCode))
    throw new ForbiddenException();
}
export function requireAssignmentRole(actor: Actor) {
  if (
    !["ADMIN", "SUPERVISOR", "TECHNICIAN", "MANAGER"].includes(actor.roleCode)
  )
    throw new ForbiddenException();
}
@Injectable()
export class CatalogService {
  constructor(private readonly db: Database) {}
  private async ensureQrAvailable(tx: Prisma.TransactionClient, qrCode: string, ownId?: string) {
    // The scanner accepts both the printed code and a legacy UUID alias.
    const uuid = idSchema.safeParse(qrCode);
    const collision = await tx.device.findFirst({ where: { OR: [
      { qrCode, ...(ownId ? { id: { not: ownId } } : {}) },
      ...(uuid.success ? [{ qrIdentifier: uuid.data }] : []),
    ] } });
    if (collision) throw new ConflictException("QR_CODE_ALREADY_USED");
  }
  private async run<T>(
    identity: Identity,
    write: boolean,
    fn: (tx: Prisma.TransactionClient, actor: Actor) => Promise<T>,
  ) {
    try {
      return await serializable(this.db, async (tx) => {
        // Same order as identity administration; permissions cannot change mid-mutation.
        if (write)
          await tx.$queryRaw`SELECT id FROM dbo.Bootstrap WITH (UPDLOCK,HOLDLOCK) WHERE id=1`;
        return fn(tx, await actorFor(tx, identity));
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        ["P2002", "P2003", "P2025", "P2034"].includes(e.code)
      )
        throw new ConflictException("Conflict; reload and retry");
      throw e;
    }
  }
  private async plant(
    tx: Prisma.TransactionClient,
    actor: Actor,
    plantId: string,
  ) {
    if (actor.roleCode !== "ADMIN" && !actor.plantIds.includes(plantId))
      throw new NotFoundException();
    const plant = await tx.plant.findUnique({ where: { id: plantId } });
    if (!plant?.active) throw new NotFoundException();
    return plant;
  }
  private async group(
    tx: Prisma.TransactionClient,
    actor: Actor,
    id: string,
    write = false,
  ) {
    if (write)
      await tx.$queryRaw`SELECT id FROM dbo.TaskGroup WITH (UPDLOCK,HOLDLOCK) WHERE id=${id}`;
    const group = await tx.taskGroup.findUnique({ where: { id } });
    if (!group) throw new NotFoundException();
    const plant = await this.plant(tx, actor, group.plantId);
    return { group, plant };
  }
  devices(identity: Identity, raw: unknown) {
    const plantId = parse(idSchema, raw);
    return this.run(identity, false, async (tx, a) => {
      await this.plant(tx, a, plantId);
      return tx.device.findMany({
        where: { plantId },
        orderBy: { name: "asc" },
      });
    });
  }
  groups(identity: Identity, raw: unknown) {
    const plantId = parse(idSchema, raw);
    return this.run(identity, false, async (tx, a) => {
      await this.plant(tx, a, plantId);
      return tx.taskGroup.findMany({
        where: { plantId },
        orderBy: { name: "asc" },
      });
    });
  }
  private async location(
    tx: Prisma.TransactionClient,
    plantId: string,
    locationId: string | null,
  ) {
    if (
      locationId &&
      !(await tx.location.findFirst({
        where: { id: locationId, plantId, active: true },
      }))
    )
      throw new NotFoundException();
  }
  createDevice(identity: Identity, input: unknown) {
    const data = parse(deviceInput, input);
    return this.run(identity, true, async (tx, a) => {
      requireCatalogRole(a);
      await this.plant(tx, a, data.plantId);
      await this.location(tx, data.plantId, data.locationId);
      await tx.$queryRaw`SELECT id FROM dbo.Plant WITH (UPDLOCK,HOLDLOCK) WHERE id=${data.plantId}`;
      const plant = await tx.plant.findUniqueOrThrow({where:{id:data.plantId}});
      const count = await tx.device.count({where:{plantId:data.plantId}});
      let next = count + 1;
      let qrCode = data.qrCode ?? `${plant.code.toUpperCase()}${String(next).padStart(5, "0")}`;
      if (!data.qrCode) {
        while (await tx.device.findFirst({ where: { qrCode } })) {
          qrCode = `${plant.code.toUpperCase()}${String(++next).padStart(5, "0")}`;
        }
      }
      await this.ensureQrAvailable(tx, qrCode);
      const result = await tx.device.create({ data: {...data, qrCode} });
      await audit(
        tx,
        a,
        "DEVICE_CREATED",
        result.id,
        null,
        result,
        data.plantId,
      );
      return result;
    });
  }
  updateDevice(identity: Identity, raw: string, input: unknown) {
    const id = parse(idSchema, raw);
    const { expectedVersion, qrChangeReason, ...data } = parse(deviceUpdate, input);
    return this.run(identity, true, async (tx, a) => {
      requireCatalogRole(a);
      const before = await tx.device.findUnique({ where: { id } });
      if (!before) throw new NotFoundException();
      await this.plant(tx, a, before.plantId);
      if (before.version !== expectedVersion) throw new ConflictException();
      const qrChanged = data.qrCode !== undefined && data.qrCode !== before.qrCode;
      if (qrChanged) {
        if (!qrChangeReason) throw new BadRequestException("QR_CHANGE_REASON_REQUIRED");
        await this.ensureQrAvailable(tx, data.qrCode!, id);
      }
      const { locationId, ...fields } = data;
      // locationId participates in a composite FK sharing plantId with another
      // relation. Never mix it into Prisma's checked scalar update payload.
      // An unchanged location is left untouched. A requested move/clear uses a
      // parameterised update in this same serializable transaction, preserving
      // plantId and letting the composite database FK enforce the plant scope.
      if (locationId !== before.locationId) {
        await this.location(tx, before.plantId, locationId);
        // A bound JS null can be inferred as SQL int. Use a literal NULL for
        // clearing this uniqueidentifier FK; bind non-null UUIDs explicitly.
        const changed = locationId === null
          ? await tx.$executeRaw`UPDATE dbo.Device SET locationId=NULL WHERE id=${id} AND version=${expectedVersion}`
          : await tx.$executeRaw`UPDATE dbo.Device SET locationId=CONVERT(uniqueidentifier, ${locationId}) WHERE id=${id} AND version=${expectedVersion}`;
        if (changed !== 1) throw new ConflictException();
      }
      const result = await tx.device.update({
        where: { id, version: expectedVersion },
        data: { ...fields, ...(qrChanged ? { qrIdentifier: randomUUID() } : {}), version: { increment: 1 } },
      });
      await audit(tx, a, "DEVICE_UPDATED", id, before, result, before.plantId);
      if (qrChanged) {
        await tx.auditEvent.create({ data: {
          actor: a.id, action: "DEVICE_QR_CHANGED", entityId: id, plantId: before.plantId,
          reason: qrChangeReason,
          beforeJson: JSON.stringify({ qrCode: before.qrCode, qrIdentifier: before.qrIdentifier }),
          afterJson: JSON.stringify({ qrCode: result.qrCode, qrIdentifier: result.qrIdentifier }),
        } });
      }
      return result;
    });
  }
  createGroup(identity: Identity, input: unknown) {
    const data = parse(groupInput, input);
    return this.run(identity, true, async (tx, a) => {
      requireCatalogRole(a);
      await this.plant(tx, a, data.plantId);
      const result = await tx.taskGroup.create({ data });
      await audit(
        tx,
        a,
        "GROUP_CREATED",
        result.id,
        null,
        result,
        data.plantId,
      );
      return result;
    });
  }
  updateGroup(identity: Identity, raw: string, input: unknown) {
    const id = parse(idSchema, raw);
    const { expectedVersion, ...data } = parse(groupUpdate, input);
    return this.run(identity, true, async (tx, a) => {
      requireCatalogRole(a);
      const { group: before } = await this.group(tx, a, id, true);
      if (before.version !== expectedVersion) throw new ConflictException();
      const result = await tx.taskGroup.update({
        where: { id, version: expectedVersion },
        data: { ...data, version: { increment: 1 } },
      });
      await audit(tx, a, "GROUP_UPDATED", id, before, result, before.plantId);
      return result;
    });
  }
  assignments(identity: Identity, raw: string) {
    const id = parse(idSchema, raw);
    return this.run(identity, false, async (tx, a) => {
      requireAssignmentRole(a);
      const { group, plant } = await this.group(tx, a, id);
      return {
        groupVersion: group.version,
        timeZone: plant.timeZone,
        today: businessDate(new Date(), plant.timeZone),
        items: await tx.taskGroupAssignment.findMany({
          where: { taskGroupId: id },
          orderBy: { validFromDate: "asc" },
        }),
      };
    });
  }
  performers(identity: Identity, raw: string) {
    const id = parse(idSchema, raw);
    return this.run(identity, false, async (tx, a) => {
      requireAssignmentRole(a);
      const { group } = await this.group(tx, a, id);
      return tx.user.findMany({
        where: {
          tenantId: identity.tenantId,
          active: true,
          OR: [
            { roleCode: "ADMIN" },
            { userPlants: { some: { plantId: group.plantId, active: true } } },
          ],
        },
        select: { id: true, displayName: true, roleCode: true },
        orderBy: { displayName: "asc" },
      });
    });
  }
  replace(identity: Identity, raw: string, input: unknown) {
    const id = parse(idSchema, raw);
    const dto = parse(assignmentInput, input);
    return this.run(identity, true, async (tx, a) => {
      requireAssignmentRole(a);
      const { group, plant } = await this.group(tx, a, id, true);
      if (!group.active) throw new ConflictException("Group inactive");
      if (group.version !== dto.expectedGroupVersion)
        throw new ConflictException();
      const recipient = await tx.user.findFirst({
        where: {
          id: dto.performerId,
          tenantId: identity.tenantId,
          active: true,
          OR: [
            { roleCode: "ADMIN" },
            { userPlants: { some: { plantId: group.plantId, active: true } } },
          ],
        },
      });
      if (!recipient) throw new NotFoundException();
      const from = new Date(dto.fromDate + "T00:00:00.000Z");
      const to = dto.toDate ? new Date(dto.toDate + "T00:00:00.000Z") : null;
      const before = await tx.taskGroupAssignment.findMany({
        where: { taskGroupId: id },
        orderBy: { validFromDate: "asc" },
      });
      const executions = await tx.dailyGroupExecution.findMany({
        where: { taskGroupId: id },
        select: { businessDate: true },
      });
      const change = replaceRange(
        before,
        { from, to, performerId: recipient.id },
        executions.map((e) => e.businessDate),
        businessDate(new Date(), plant.timeZone),
      );
      for (const row of change.left)
        await tx.taskGroupAssignment.update({
          where: { id: row.id, version: row.version },
          data: { validToDate: row.validToDate, version: { increment: 1 } },
        });
      for (const row of change.removed)
        await tx.taskGroupAssignment.delete({
          where: { id: row.id, version: row.version },
        });
      for (const row of change.created)
        await tx.taskGroupAssignment.create({
          data: {
            ...row,
            taskGroupId: id,
            plantId: group.plantId,
            createdBy: a.id,
          },
        });
      const result = await tx.taskGroup.update({
        where: { id, version: dto.expectedGroupVersion },
        data: { version: { increment: 1 } },
      });
      const after = await tx.taskGroupAssignment.findMany({
        where: { taskGroupId: id },
        orderBy: { validFromDate: "asc" },
      });
      await audit(
        tx,
        a,
        "ASSIGNMENT_RANGE_REPLACED",
        id,
        before,
        { reason: dto.reason, assignments: after },
        group.plantId,
      );
      return { groupVersion: result.version };
    });
  }
}
@Controller()
export class CatalogController {
  constructor(private readonly service: CatalogService) {}
  @Get("devices") devices(
    @Req() r: AuthRequest,
    @Query("plantId") plantId: unknown,
  ) {
    return this.service.devices(r.identity!, plantId);
  }
  @Post("devices") createDevice(@Req() r: AuthRequest, @Body() body: unknown) {
    return this.service.createDevice(r.identity!, body);
  }
  @Patch("devices/:id") updateDevice(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.service.updateDevice(r.identity!, id, body);
  }
  @Get("task-groups") groups(
    @Req() r: AuthRequest,
    @Query("plantId") plantId: unknown,
  ) {
    return this.service.groups(r.identity!, plantId);
  }
  @Post("task-groups") createGroup(
    @Req() r: AuthRequest,
    @Body() body: unknown,
  ) {
    return this.service.createGroup(r.identity!, body);
  }
  @Patch("task-groups/:id") updateGroup(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.service.updateGroup(r.identity!, id, body);
  }
  @Get("task-groups/:id/assignments") assignments(
    @Req() r: AuthRequest,
    @Param("id") id: string,
  ) {
    return this.service.assignments(r.identity!, id);
  }
  @Get("task-groups/:id/performers") performers(
    @Req() r: AuthRequest,
    @Param("id") id: string,
  ) {
    return this.service.performers(r.identity!, id);
  }
  @Put("task-groups/:id/assignment-range") replace(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.service.replace(r.identity!, id, body);
  }
}
