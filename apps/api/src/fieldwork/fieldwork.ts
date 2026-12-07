import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Query,
  Req,
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { Database } from "../database";
import { Clock } from "../clock";
import { Identity, AuthRequest } from "../auth";
import {
  domainTransaction,
  accessiblePlant,
  parse,
  audit,
} from "../domain-context";
import { requireCatalogRole } from "../catalog";
import { assertMutable } from "../executions/result-values";
import { businessDate } from "../assignment-range";
import { historyVisibility } from "../history-visibility";
import { verifyInput, fileInput, documentInput } from "./contracts";
export function qrMatches(
  code: string,
  device: { qrCode: string | null; qrIdentifier: string },
) {
  return (
    code === device.qrCode ||
    code.toLowerCase() === device.qrIdentifier.toLowerCase()
  );
}
export async function normaliseImage(base64: string, mime: string) {
  if (
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      base64,
    )
  )
    throw new BadRequestException();
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length > 262144 || bytes.length < 8)
    throw new BadRequestException();
  const matches =
    mime === "image/png"
      ? bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (!matches) throw new BadRequestException();
  try {
    const content = await sharp(bytes, {
      limitInputPixels: 16000000,
      animated: false,
    })
      .rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 75 })
      .toBuffer();
    if (content.length > 262144) throw new Error();
    return content;
  } catch {
    throw new BadRequestException("Invalid or oversized image");
  }
}
const metadata = (f: {
  id: string;
  title: string;
  mime: string;
  kind: string;
  createdAt: Date;
}) => ({ ...f, createdAt: f.createdAt.toISOString() });
@Injectable()
export class FieldworkService {
  constructor(
    private readonly db: Database,
    private readonly clock: Clock,
  ) {}
  verifications(identity: Identity, raw: string, input?: unknown) {
    const id = parse(z.uuid(), raw),
      dto = input === undefined ? undefined : parse(verifyInput, input);
    return domainTransaction(this.db, identity, !!dto, async (tx, a) => {
      if (dto)
        await tx.$queryRaw`SELECT id FROM dbo.DailyGroupExecution WITH(UPDLOCK,HOLDLOCK) WHERE id=${id}`;
      const e = await tx.dailyGroupExecution.findUnique({
        where: { id },
        include: { taskOccurrences: true },
      });
      if (!e) throw new NotFoundException();
      const plant = await accessiblePlant(tx, a, e.plantId);
      if (e.performerId !== a.id) throw new ForbiddenException();
      if (dto) {
        const today = businessDate(this.clock.now(), plant.timeZone);
        assertMutable(e, a.id, e.version, today, "DRAFT");
        if (!e.taskOccurrences.some((o) => o.deviceId === dto.deviceId))
          throw new NotFoundException();
        const d = await tx.device.findUnique({ where: { id: dto.deviceId } });
        if (!d?.active || !qrMatches(dto.code, d))
          throw new BadRequestException("QR does not match this device");
        const old = await tx.deviceVerification.findUnique({
          where: { executionId_deviceId: { executionId: id, deviceId: d.id } },
        });
        if (!old) {
          await tx.deviceVerification.create({
            data: { executionId: id, deviceId: d.id, actorId: a.id },
          });
          await audit(
            tx,
            a,
            "DEVICE_QR_VERIFIED",
            d.id,
            null,
            { executionId: id },
            plant.id,
          );
        }
        if (today !== businessDate(this.clock.now(), plant.timeZone))
          throw new ConflictException("DAY_CLOSED");
      }
      return {
        deviceIds: (
          await tx.deviceVerification.findMany({
            where: { executionId: id, actorId: a.id },
          })
        ).map((v) => v.deviceId),
      };
    });
  }
  async resources(identity: Identity, raw: string, occurrence?: unknown) {
    const id = parse(z.uuid(), raw),
      occurrenceId =
        occurrence === undefined ? undefined : parse(z.uuid(), occurrence);
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      const d = await tx.device.findUnique({ where: { id } });
      if (!d) throw new NotFoundException();
      const plant = await accessiblePlant(tx, a, d.plantId);
      if (occurrenceId) {
        const visible = await historyVisibility(
          tx,
          a,
          d.plantId,
          plant.timeZone,
          this.clock.now(),
        );
        if (
          !(await tx.taskOccurrence.findFirst({
            where: {
              id: occurrenceId,
              deviceId: id,
              dailyGroupExecution: visible,
            },
          }))
        )
          throw new NotFoundException();
      }
      const files = await tx.fieldAttachment.findMany({
        where: {
          deviceId: id,
          OR: [
            { kind: "REFERENCE" },
            ...(occurrenceId ? [{ occurrenceId }] : []),
          ],
        },
        select: {
          id: true,
          title: true,
          mime: true,
          kind: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      });
      const documents = await tx.deviceDocument.findMany({
        where: { deviceId: id },
        select: { id: true, title: true, url: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      });
      return { files: files.map(metadata), documents };
    });
  }
  async addFile(identity: Identity, raw: string, input: unknown) {
    const deviceId = parse(z.uuid(), raw),
      dto = parse(fileInput, input),
      content = await normaliseImage(dto.base64, dto.mime),
      sha256 = createHash("sha256").update(content).digest("hex");
    return domainTransaction(this.db, identity, true, async (tx, a) => {
      const d = await tx.device.findUnique({ where: { id: deviceId } });
      if (!d?.active) throw new NotFoundException();
      const plant = await accessiblePlant(tx, a, d.plantId);
      let today: string | undefined;
      if (dto.occurrenceId) {
        const o = await tx.taskOccurrence.findFirst({
          where: { id: dto.occurrenceId, deviceId },
        });
        if (!o) throw new NotFoundException();
        await tx.$queryRaw`SELECT id FROM dbo.DailyGroupExecution WITH(UPDLOCK,HOLDLOCK) WHERE id=${o.executionId}`;
        const e = await tx.dailyGroupExecution.findUniqueOrThrow({
          where: { id: o.executionId },
        });
        today = businessDate(this.clock.now(), plant.timeZone);
        assertMutable(e, a.id, e.version, today, "DRAFT");
        if (
          e.qrRequired &&
          !(await tx.deviceVerification.findUnique({
            where: { executionId_deviceId: { executionId: e.id, deviceId } },
          }))
        )
          throw new ConflictException("QR_REQUIRED");
      } else requireCatalogRole(a);
      const old = await tx.fieldAttachment.findUnique({
        where: { id: dto.id },
      });
      if (old) {
        if (
          old.actorId !== a.id ||
          old.deviceId !== deviceId ||
          old.occurrenceId !== (dto.occurrenceId ?? null) ||
          old.title !== dto.title ||
          old.sha256 !== sha256
        )
          throw new ConflictException();
        return metadata({
          id: old.id,
          title: old.title,
          mime: old.mime,
          kind: old.kind,
          createdAt: old.createdAt,
        });
      }
      if (
        (await tx.fieldAttachment.count({
          where: { deviceId, occurrenceId: dto.occurrenceId ?? null },
        })) >= 20
      )
        throw new ConflictException("Attachment limit reached");
      const f = await tx.fieldAttachment.create({
        data: {
          id: dto.id,
          deviceId,
          occurrenceId: dto.occurrenceId ?? null,
          kind: dto.occurrenceId ? "CONTROL" : "REFERENCE",
          title: dto.title,
          mime: "image/jpeg",
          content: new Uint8Array(content),
          sha256,
          actorId: a.id,
        },
        select: {
          id: true,
          title: true,
          mime: true,
          kind: true,
          createdAt: true,
        },
      });
      await audit(
        tx,
        a,
        "FIELD_ATTACHMENT_ADDED",
        f.id,
        null,
        { deviceId, occurrenceId: dto.occurrenceId ?? null, sha256 },
        plant.id,
      );
      if (today && today !== businessDate(this.clock.now(), plant.timeZone))
        throw new ConflictException("DAY_CLOSED");
      return metadata(f);
    });
  }
  addDocument(identity: Identity, raw: string, input: unknown) {
    const deviceId = parse(z.uuid(), raw),
      dto = parse(documentInput, input);
    return domainTransaction(this.db, identity, true, async (tx, a) => {
      requireCatalogRole(a);
      const d = await tx.device.findUnique({ where: { id: deviceId } });
      if (!d?.active) throw new NotFoundException();
      await accessiblePlant(tx, a, d.plantId);
      const old = await tx.deviceDocument.findUnique({ where: { id: dto.id } });
      if (old) {
        if (
          old.deviceId !== deviceId ||
          old.title !== dto.title ||
          old.url !== dto.url ||
          old.actorId !== a.id
        )
          throw new ConflictException();
        return { id: old.id, title: old.title, url: old.url };
      }
      if ((await tx.deviceDocument.count({ where: { deviceId } })) >= 20)
        throw new ConflictException();
      const result = await tx.deviceDocument.create({
        data: { ...dto, deviceId, actorId: a.id },
        select: { id: true, title: true, url: true },
      });
      await audit(
        tx,
        a,
        "DEVICE_DOCUMENT_ADDED",
        dto.id,
        null,
        { deviceId, title: dto.title, url: dto.url },
        d.plantId,
      );
      return result;
    });
  }
  file(identity: Identity, raw: string) {
    const id = parse(z.uuid(), raw);
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      const f = await tx.fieldAttachment.findUnique({ where: { id } });
      if (!f) throw new NotFoundException();
      const d = await tx.device.findUniqueOrThrow({
        where: { id: f.deviceId },
      });
      const plant = await accessiblePlant(tx, a, d.plantId);
      if (f.occurrenceId) {
        const visible = await historyVisibility(
          tx,
          a,
          d.plantId,
          plant.timeZone,
          this.clock.now(),
        );
        if (
          !(await tx.taskOccurrence.findFirst({
            where: { id: f.occurrenceId, dailyGroupExecution: visible },
          }))
        )
          throw new NotFoundException();
      }
      return {
        id: f.id,
        title: f.title,
        mime: f.mime,
        kind: f.kind,
        createdAt: f.createdAt.toISOString(),
        base64: Buffer.from(f.content).toString("base64"),
      };
    });
  }
}
@Controller()
export class FieldworkController {
  constructor(private readonly service: FieldworkService) {}
  @Get("executions/:id/device-verifications") verifications(
    @Req() r: AuthRequest,
    @Param("id") id: string,
  ) {
    return this.service.verifications(r.identity, id);
  }
  @Post("executions/:id/device-verifications") verify(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.service.verifications(r.identity, id, body);
  }
  @Get("devices/:id/resources") resources(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Query("occurrenceId") oid: unknown,
  ) {
    return this.service.resources(r.identity, id, oid);
  }
  @Post("devices/:id/files") addFile(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.service.addFile(r.identity, id, body);
  }
  @Post("devices/:id/documents") addDocument(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.service.addDocument(r.identity, id, body);
  }
  @Get("field-files/:id") file(@Req() r: AuthRequest, @Param("id") id: string) {
    return this.service.file(r.identity, id);
  }
}
