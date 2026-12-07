import {
  Body,
  Controller,
  Get,
  Injectable,
  Param,
  Patch,
  Post,
  Query,
  Req,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import {z} from "zod";
import {parse,actorFor,audit} from "./domain-context";
import { Database } from "./database";
import { AuthRequest, Identity } from "./auth";
import { serializable } from "./transaction";
import { Actor, mayManageUser, requireAdmin, requireManager } from "./policy";
import { idSchema, plantInput, plantUpdate, locationInput, locationUpdate, userInput, userUpdate, membershipInput } from "./contracts";
@Injectable()
export class AdminService {
  constructor(private readonly db: Database) {}
  private async run<T>(
    identity: Identity,
    write: boolean,
    fn: (tx: Prisma.TransactionClient, actor: Actor) => Promise<T>,
  ): Promise<T> {
    try {
      return await serializable(this.db, async (tx) => {
        // One shared lock for small-volume identity administration. Serializes both
        // last-admin removal and role/membership checks, before any user row locks.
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
  me(identity: Identity) {
    return this.run(identity, false, async (tx, actor) => ({
      ...actor,
      displayName: (await tx.user.findUniqueOrThrow({ where: { id: actor.id }, select: { displayName: true } })).displayName,
      plants: await tx.plant.findMany({
        where: {
          active: true,
          ...(actor.roleCode === "ADMIN" ? {} : { id: { in: actor.plantIds } }),
        },
        orderBy: { name: "asc" },
      }),
    }));
  }
  plants(identity: Identity) {
    return this.run(identity, false, (tx, actor) =>
      tx.plant.findMany({
        where:
          actor.roleCode === "ADMIN"
            ? {}
            : { id: { in: actor.plantIds }, active: true },
        orderBy: { name: "asc" },
        take: 200,
      }),
    );
  }
  createPlant(identity: Identity, input: unknown) {
    const data = parse(plantInput, input);
    return this.run(identity, true, async (tx, actor) => {
      requireAdmin(actor);
      const result = await tx.plant.create({ data });
      await audit(
        tx,
        actor,
        "PLANT_CREATED",
        result.id,
        null,
        result,
        result.id,
      );
      return result;
    });
  }
  updatePlant(identity: Identity, rawId: string, input: unknown) {
    const id = parse(idSchema, rawId);
    const { expectedVersion, ...data } = parse(plantUpdate, input);
    return this.run(identity, true, async (tx, actor) => {
      requireAdmin(actor);
      const before = await tx.plant.findUnique({ where: { id } });
      if (!before) throw new NotFoundException();
      if (before.version !== expectedVersion) throw new ConflictException();
      if (
        before.timeZone !== data.timeZone &&
        (await tx.dailyGroupExecution.count({ where: { plantId: id } }))
      )
        throw new ConflictException("Time zone is fixed after first execution");
      const result = await tx.plant.update({
        where: { id, version: expectedVersion },
        data: { ...data, version: { increment: 1 } },
      });
      await audit(tx, actor, "PLANT_UPDATED", id, before, result, id);
      return result;
    });
  }
  locations(identity: Identity, rawPlant: unknown) {
    const plantId = parse(idSchema, rawPlant);
    return this.run(identity, false, async (tx, actor) => {
      if (actor.roleCode !== "ADMIN" && !actor.plantIds.includes(plantId))
        throw new NotFoundException();
      return tx.location.findMany({
        where: { plantId },
        orderBy: { name: "asc" },
        take: 200,
      });
    });
  }
  createLocation(identity: Identity, input: unknown) {
    const data = parse(locationInput, input);
    return this.run(identity, true, async (tx, actor) => {
      requireAdmin(actor);
      const result = await tx.location.create({ data });
      await audit(
        tx,
        actor,
        "LOCATION_CREATED",
        result.id,
        null,
        result,
        result.plantId,
      );
      return result;
    });
  }
  updateLocation(identity: Identity, rawId: string, input: unknown) {
    const id = parse(idSchema, rawId);
    const { expectedVersion, ...data } = parse(locationUpdate, input);
    return this.run(identity, true, async (tx, actor) => {
      requireAdmin(actor);
      const before = await tx.location.findUnique({ where: { id } });
      if (!before) throw new NotFoundException();
      if (before.version !== expectedVersion) throw new ConflictException();
      const result = await tx.location.update({
        where: { id, version: expectedVersion },
        data: { ...data, version: { increment: 1 } },
      });
      await audit(
        tx,
        actor,
        "LOCATION_UPDATED",
        id,
        before,
        result,
        before.plantId,
      );
      return result;
    });
  }
  users(identity: Identity, rawPage: unknown, rawPlant?: unknown) {
    const plantId = parse(idSchema.optional(), rawPlant);
    const page = parse(
      z.coerce.number().int().min(1).max(100000).default(1),
      rawPage,
    );
    return this.run(identity, false, async (tx, actor) => {
      requireManager(actor);
      if (
        plantId &&
        actor.roleCode !== "ADMIN" &&
        !actor.plantIds.includes(plantId)
      )
        throw new NotFoundException();
      const where: Prisma.UserWhereInput = {
        tenantId: identity.tenantId,
        ...(plantId
          ? { AND: { userPlants: { some: { plantId, active: true } } } }
          : {}),
        ...(actor.roleCode === "ADMIN"
          ? {}
          : {
              userPlants: {
                some: { active: true, plantId: { in: actor.plantIds } },
              },
            }),
      };
      const [rows, total] = await Promise.all([
        tx.user.findMany({
          where,
          include: { userPlants: true },
          orderBy: { id: "asc" },
          skip: (page - 1) * 25,
          take: 25,
        }),
        tx.user.count({ where }),
      ]);
      return {
        page,
        total,
        items: rows.map((row) => {
          let editable = true;
          try {
            mayManageUser(
              actor,
              { ...row, plantIds: row.userPlants.map((p) => p.plantId) },
              row.roleCode,
            );
          } catch {
            editable = false;
          }
          return {
            id: row.id,
            objectId: row.objectId,
            displayName: row.displayName,
            roleCode: row.roleCode,
            active: row.active,
            version: row.version,
            editable,
            memberships: row.userPlants
              .filter(
                (p) =>
                  actor.roleCode === "ADMIN" ||
                  actor.plantIds.includes(p.plantId),
              )
              .map((p) => ({ plantId: p.plantId, active: p.active })),
          };
        }),
      };
    });
  }
  createUser(identity: Identity, input: unknown) {
    const data = parse(userInput, input);
    return this.run(identity, true, async (tx, actor) => {
      requireManager(actor);
      if (
        actor.roleCode !== "ADMIN" &&
        (!["OPERATOR", "SUPERVISOR", "TECHNICIAN"].includes(data.roleCode) ||
          data.plantIds.length === 0 ||
          data.plantIds.some((id) => !actor.plantIds.includes(id)))
      )
        throw new ForbiddenException();
      if (data.roleCode === "ADMIN" && data.plantIds.length)
        throw new BadRequestException("Administrator has global scope");
      if (
        (await tx.plant.count({
          where: { id: { in: data.plantIds }, active: true },
        })) !== data.plantIds.length
      )
        throw new BadRequestException("Invalid plants");
      // Provision exact tenant/object identity only. Never attach an existing account by email.
      const result = await tx.user.create({
        data: {
          tenantId: identity.tenantId,
          objectId: data.objectId,
          displayName: data.displayName,
          roleCode: data.roleCode,
          userPlants: { create: data.plantIds.map((plantId) => ({ plantId })) },
        },
      });
      await audit(tx, actor, "USER_CREATED", result.id, null, data);
      return result;
    });
  }
  updateUser(identity: Identity, rawId: string, input: unknown) {
    const id = parse(idSchema, rawId);
    const { expectedVersion, ...data } = parse(userUpdate, input);
    return this.run(identity, true, async (tx, actor) => {
      const before = await tx.user.findUnique({
        where: { id, tenantId: identity.tenantId },
        include: { userPlants: true },
      });
      if (!before) throw new NotFoundException();
      mayManageUser(
        actor,
        { ...before, plantIds: before.userPlants.map((p) => p.plantId) },
        data.roleCode,
      );
      if (before.version !== expectedVersion) throw new ConflictException();
      if (
        before.active &&
        before.roleCode === "ADMIN" &&
        (!data.active || data.roleCode !== "ADMIN") &&
        (await tx.user.count({ where: { active: true, roleCode: "ADMIN" } })) <=
          1
      )
        throw new ConflictException("Last active administrator");
      const result = await tx.user.update({
        where: { id, version: expectedVersion },
        data: { ...data, version: { increment: 1 } },
      });
      await audit(tx, actor, "USER_UPDATED", id, before, result);
      return result;
    });
  }
  membership(
    identity: Identity,
    rawId: string,
    rawPlant: string,
    input: unknown,
  ) {
    const id = parse(idSchema, rawId);
    const plantId = parse(idSchema, rawPlant);
    const data = parse(membershipInput, input);
    return this.run(identity, true, async (tx, actor) => {
      requireManager(actor);
      const target = await tx.user.findUnique({
        where: { id, tenantId: identity.tenantId },
        include: { userPlants: true },
      });
      if (!target) throw new NotFoundException();
      if (
        actor.roleCode !== "ADMIN" &&
        (actor.id === id ||
          ["ADMIN", "MANAGER"].includes(target.roleCode) ||
          !actor.plantIds.includes(plantId) ||
          !target.userPlants.some(
            (p) => p.active && actor.plantIds.includes(p.plantId),
          ))
      )
        throw new ForbiddenException();
      if (target.roleCode === "ADMIN")
        throw new BadRequestException("Administrator has global scope");
      if (target.version !== data.expectedVersion)
        throw new ConflictException();
      if (
        !(await tx.plant.findUnique({ where: { id: plantId, active: true } }))
      )
        throw new NotFoundException();
      const before =
        target.userPlants.find((p) => p.plantId === plantId) ?? null;
      const result = await tx.userPlant.upsert({
        where: { userId_plantId: { userId: id, plantId } },
        create: { userId: id, plantId, active: data.active },
        update: { active: data.active },
      });
      await tx.user.update({
        where: { id, version: data.expectedVersion },
        data: { version: { increment: 1 } },
      });
      await audit(tx, actor, "MEMBERSHIP_UPDATED", id, before, result, plantId);
      return { ...result, version: data.expectedVersion + 1 };
    });
  }
}
@Controller()
export class AdminController {
  constructor(private readonly service: AdminService) {}
  @Get("me") me(@Req() r: AuthRequest) {
    return this.service.me(r.identity);
  }
  @Get("plants") plants(@Req() r: AuthRequest) {
    return this.service.plants(r.identity);
  }
  @Post("plants") createPlant(@Req() r: AuthRequest, @Body() b: unknown) {
    return this.service.createPlant(r.identity, b);
  }
  @Patch("plants/:id") updatePlant(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.updatePlant(r.identity, id, b);
  }
  @Get("locations") locations(
    @Req() r: AuthRequest,
    @Query("plantId") id: unknown,
  ) {
    return this.service.locations(r.identity, id);
  }
  @Post("locations") createLocation(@Req() r: AuthRequest, @Body() b: unknown) {
    return this.service.createLocation(r.identity, b);
  }
  @Patch("locations/:id") updateLocation(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.updateLocation(r.identity, id, b);
  }
  @Get("users") users(
    @Req() r: AuthRequest,
    @Query("page") page: unknown,
    @Query("plantId") plantId: unknown,
  ) {
    return this.service.users(r.identity, page, plantId);
  }
  @Post("users") createUser(@Req() r: AuthRequest, @Body() b: unknown) {
    return this.service.createUser(r.identity, b);
  }
  @Patch("users/:id") updateUser(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.updateUser(r.identity, id, b);
  }
  @Patch("users/:id/plants/:plantId") membership(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Param("plantId") plant: string,
    @Body() b: unknown,
  ) {
    return this.service.membership(r.identity, id, plant, b);
  }
}
