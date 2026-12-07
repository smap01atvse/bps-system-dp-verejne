import {
  Body,
  Controller,
  Get,
  Injectable,
  Param,
  Post,
  Query,
  Req,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, DeviceReading } from "@prisma/client";
import { z } from "zod";
import { Database } from "../database";
import { Clock } from "../clock";
import { AuthRequest, Identity } from "../auth";
import { Actor } from "../policy";
import {
  domainTransaction,
  parse,
  accessiblePlant,
  audit,
} from "../domain-context";
import { readingInput, correctionInput } from "./contracts";
import {
  canonicalHours,
  readingHash,
  readingChain,
  requireCorrectionRole,
  validateNeighbours,
} from "./values";
type Command = {
  operationId: string;
  valueHours: string;
  allowDecrease?: boolean;
  reason?: string;
};
export function readingView(r: DeviceReading) {
  return {
    id: r.id,
    deviceId: r.deviceId,
    valueHours: canonicalHours(r.valueHours.toFixed(1)),
    decreaseAllowed: r.decreaseAllowed,
    observedAt: r.observedAt.toISOString(),
    recordedAt: r.recordedAt.toISOString(),
    recordedBy: r.recordedBy,
    source: "MANUAL" as const,
    replacesReadingId: r.replacesReadingId,
    reason: r.reason,
    operationId: r.operationId,
  };
}
@Injectable()
export class ReadingsService {
  constructor(
    private readonly db: Database,
    private readonly clock: Clock,
  ) {}
  private async device(
    tx: Prisma.TransactionClient,
    a: Actor,
    id: string,
    write: boolean,
  ) {
    if (write)
      await tx.$queryRaw`SELECT id FROM dbo.Device WITH (UPDLOCK,HOLDLOCK) WHERE id=${id}`;
    const device = await tx.device.findUnique({ where: { id } });
    if (!device) throw new NotFoundException();
    await accessiblePlant(tx, a, device.plantId);
    return device;
  }
  list(identity: Identity, raw: string, rawPage: unknown) {
    const id = parse(z.uuid(), raw);
    const page = parse(
      z.coerce.number().int().positive().max(1000000),
      rawPage ?? 1,
    );
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      await this.device(tx, a, id, false);
      const [total, roots, corrections] = await Promise.all([
        tx.deviceReading.count({
          where: { deviceId: id, replacesReadingId: null },
        }),
        tx.deviceReading.findMany({
          where: { deviceId: id, replacesReadingId: null },
          orderBy: [{ observedAt: "desc" }, { id: "desc" }],
          take: 25,
          skip: (page - 1) * 25,
        }),
        tx.deviceReading.findMany({
          where: { deviceId: id, replacesReadingId: { not: null } },
        }),
      ]);
      return {
        page,
        total,
        items: roots.map((r) => {
          const chain = readingChain(r, corrections);
          return {
            original: readingView(r),
            effective: readingView(chain.at(-1)!),
            corrections: chain.slice(1).map(readingView),
          };
        }),
      };
    });
  }
  create(identity: Identity, raw: string, input: unknown) {
    const id = parse(z.uuid(), raw);
    const dto = parse(readingInput, input);
    return domainTransaction(this.db, identity, true, (tx, a) =>
      this.appendInTransaction(tx, a, id, dto),
    );
  }
  correct(identity: Identity, raw: string, input: unknown) {
    const id = parse(z.uuid(), raw);
    const dto = parse(correctionInput, input);
    return domainTransaction(this.db, identity, true, async (tx, a) => {
      requireCorrectionRole(a);
      const target = await tx.deviceReading.findUnique({ where: { id } });
      if (!target) throw new NotFoundException();
      return this.appendInTransaction(tx, a, target.deviceId, dto, target.id);
    });
  }
  /** Internal I1-09 integration point: caller must hold the rights lock in the SAME transaction. */
  async appendInTransaction(
    tx: Prisma.TransactionClient,
    a: Actor,
    deviceId: string,
    input: Command,
    replacesReadingId?: string,
  ) {
    const dto = parse(
      replacesReadingId ? correctionInput : readingInput,
      input,
    );
    const device = await this.device(tx, a, deviceId, true);
    deviceId = device.id;
    replacesReadingId = replacesReadingId?.toLowerCase();
    if (replacesReadingId || dto.allowDecrease) requireCorrectionRole(a);
    const valueHours = canonicalHours(dto.valueHours);
    const allowDecrease = dto.allowDecrease ?? false;
    const reason = dto.reason ?? null;
    const requestHash = readingHash(
      replacesReadingId ? "CORRECTION" : "READING",
      replacesReadingId ?? deviceId,
      valueHours,
      allowDecrease,
      reason,
    );
    const existing = await tx.deviceReading.findUnique({
      where: {
        recordedBy_operationId: {
          recordedBy: a.id,
          operationId: dto.operationId,
        },
      },
    });
    if (existing) {
      if (
        existing.deviceId !== deviceId ||
        existing.requestHash !== requestHash
      )
        throw new ConflictException("Operation id reused with different input");
      return readingView(existing);
    }
    const now = this.clock.now();
    const rows = await tx.deviceReading.findMany({
      where: { deviceId },
      orderBy: [{ observedAt: "asc" }, { id: "asc" }],
    });
    const roots = rows.filter((r) => !r.replacesReadingId);
    let root: DeviceReading | undefined;
    if (replacesReadingId) {
      const target = rows.find((r) => r.id === replacesReadingId);
      if (!target) throw new NotFoundException();
      if (rows.some((r) => r.replacesReadingId === target.id))
        throw new ConflictException("Correct only the current leaf");
      if (now < target.recordedAt)
        throw new ConflictException("Correction cannot precede its source");
      const seen = new Set<string>();
      root = target;
      while (root.replacesReadingId) {
        if (seen.has(root.id)) throw new ConflictException();
        seen.add(root.id);
        root = rows.find((r) => r.id === root!.replacesReadingId);
        if (!root) throw new ConflictException("Missing original reading");
      }
    } else {
      if (!device.active) throw new ConflictException("Device inactive");
      if (roots.at(-1) && now <= roots.at(-1)!.observedAt)
        throw new ConflictException(
          "Server time must follow the previous reading; retry later",
        );
    }
    const index = root
      ? roots.findIndex((r) => r.id === root!.id)
      : roots.length;
    const previous = roots[index - 1];
    const next = root ? roots[index + 1] : undefined;
    const leaf = (r: DeviceReading) =>
      readingView(readingChain(r, rows).at(-1)!);
    validateNeighbours(
      valueHours,
      previous ? leaf(previous) : undefined,
      next ? leaf(next) : undefined,
      allowDecrease,
    );
    const created = await tx.deviceReading.create({
      data: {
        deviceId,
        valueHours,
        decreaseAllowed: allowDecrease,
        observedAt: root?.observedAt ?? now,
        recordedAt: now,
        recordedBy: a.id,
        operationId: dto.operationId,
        requestHash,
        reason,
        replacesReadingId: replacesReadingId ?? null,
      },
    });
    await audit(
      tx,
      a,
      replacesReadingId ? "READING_CORRECTED" : "READING_CREATED",
      created.id,
      replacesReadingId
        ? readingView(rows.find((r) => r.id === replacesReadingId)!)
        : null,
      readingView(created),
      device.plantId,
    );
    return readingView(created);
  }
}
@Controller()
export class ReadingsController {
  constructor(private readonly service: ReadingsService) {}
  @Get("devices/:id/readings") list(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Query("page") page: unknown,
  ) {
    return this.service.list(r.identity!, id, page);
  }
  @Post("devices/:id/readings") create(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.service.create(r.identity!, id, body);
  }
  @Post("readings/:id/corrections") correct(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.service.correct(r.identity!, id, body);
  }
}
