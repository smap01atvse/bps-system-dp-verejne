import { createHash } from "node:crypto";
import {
  Body,
  Controller,
  Injectable,
  Param,
  Patch,
  Post,
  Req,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { z } from "zod";
import { Database } from "../database";
import { Clock } from "../clock";
import { AuthRequest, Identity } from "../auth";
import {
  accessiblePlant,
  audit,
  domainTransaction,
  parse,
} from "../domain-context";
import { businessDate } from "../assignment-range";
import { ReadingsService } from "../readings/readings";
import { readingChain } from "../readings/values";
import { executionInclude, occurrenceView, ensureSameDay, activeOccurrences } from "./planning";
import { resultInput, versionInput } from "./contracts";
import { assertComplete, assertMutable, numericValue } from "./result-values";
import { ExecutionsService } from "./executions";
@Injectable()
export class ExecutionWorkflow {
  constructor(
    private readonly db: Database,
    private readonly clock: Clock,
    private readonly readings: ReadingsService,
    private readonly executions: ExecutionsService,
  ) {}
  save(identity: Identity, rawId: string, input: unknown) {
    const id = parse(z.uuid(), rawId);
    const dto = parse(resultInput, input);
    return domainTransaction(this.db, identity, true, async (tx, a) => {
      await tx.$queryRaw`SELECT id FROM dbo.DailyGroupExecution WITH (UPDLOCK,HOLDLOCK) WHERE id=${id}`;
      const e = await tx.dailyGroupExecution.findUnique({
        where: { id },
        include: executionInclude,
      });
      if (!e) throw new NotFoundException();
      const plant = await accessiblePlant(tx, a, e.plantId);
      const today = businessDate(this.clock.now(), plant.timeZone);
      const requestHash = createHash("sha256").update(JSON.stringify(dto)).digest("hex");
      if (dto.operationId) {
        if(e.performerId!==a.id) throw new NotFoundException();
        const receipt=await tx.syncReceipt.findUnique({where:{id:dto.operationId}});
        if(receipt){
          if(receipt.executionId!==id||receipt.actorId!==a.id||receipt.requestHash!==requestHash)throw new ConflictException("OPERATION_REUSED");
          return this.executions.view(e,plant.timeZone,this.clock.now(),a.id);
        }
      }
      assertMutable(e, a.id, dto.expectedVersion, today, "DRAFT");
      if (dto.capturedAt && (businessDate(new Date(dto.capturedAt),plant.timeZone)!==today || Date.parse(dto.capturedAt)>this.clock.now().getTime()+120000 || Date.parse(dto.capturedAt)<e.startedAt.getTime()-120000))
        throw new ConflictException("INVALID_OBSERVATION_DAY");
      // Rights → execution → devices in stable order, also used by submission.
      const deviceIds = [
        ...new Set(
          e.taskOccurrences
            .filter((o) =>
              dto.items.some(
                (i) => i.occurrenceId.toLowerCase() === o.id.toLowerCase(),
              ),
            )
            .map((o) => o.deviceId),
        ),
      ].sort();
      for (const deviceId of deviceIds) {
        await tx.$queryRaw`SELECT id FROM dbo.Device WITH (UPDLOCK,HOLDLOCK) WHERE id=${deviceId}`;
        if(e.qrRequired && !await tx.deviceVerification.findUnique({where:{executionId_deviceId:{executionId:id,deviceId}}}))
          throw new ConflictException("QR_REQUIRED");
      }
      for (const i of dto.items) {
        const o = e.taskOccurrences.find(
          (o) => o.id.toLowerCase() === i.occurrenceId.toLowerCase(),
        );
        if (!o) throw new NotFoundException();
        if (o.scheduleDeferrals.length) throw new ConflictException("Control was postponed to tomorrow");
        const previous = o.inspectionResult;
        const retainedId =
          previous?.readingId ?? previous?.retainedReadingId ?? null;
        let readingId: string | null = null;
        let number: string | null = null;
        if (
          i.outcome === null ||
          i.outcome === "INFO" ||
          o.taskVersion.valueKind === "NONE"
        ) {
          if (i.numericValue !== null || i.reading || i.readingId)
            throw new BadRequestException(
              "This outcome cannot contain a measurement",
            );
        } else if (o.taskVersion.valueKind === "NUMBER") {
          if (i.numericValue === null || i.reading || i.readingId)
            throw new BadRequestException("Numeric measurement required");
          number = numericValue(i.numericValue, o.taskVersion.scale!);
        } else if (o.taskVersion.valueKind === "HOURS") {
          if (i.numericValue !== null || !!i.reading === !!i.readingId)
            throw new BadRequestException(
              "Supply exactly one authoritative reading",
            );
          if (i.reading) {
            if (retainedId)
              throw new ConflictException(
                "Correct the existing reading instead of creating another",
              );
            const reading = await this.readings.appendInTransaction(
              tx,
              a,
              o.deviceId,
              i.reading,
            );
            ensureSameDay(
              today,
              businessDate(new Date(reading.observedAt), plant.timeZone),
            );
            readingId = reading.id;
          } else {
            // An existing link may only be retained or advanced along its correction chain.
            if (!retainedId)
              throw new BadRequestException(
                "Create the reading together with its result",
              );
            const rows = await tx.deviceReading.findMany({
              where: { deviceId: o.deviceId },
            });
            const original = rows.find((r) => r.id === retainedId);
            if (
              !original ||
              !readingChain(original, rows).some(
                (r) => r.id.toLowerCase() === i.readingId!.toLowerCase(),
              )
            )
              throw new BadRequestException("Unrelated reading");
            readingId = rows.find(
              (r) => r.id.toLowerCase() === i.readingId!.toLowerCase(),
            )!.id;
          }
        }
        const now = this.clock.now();
        const data = {
          outcome: i.outcome,
          comment: i.comment,
          numericValue: number,
          readingId,
          retainedReadingId: readingId ?? retainedId,
          observedAt: i.outcome ? (previous?.observedAt ?? (dto.capturedAt ? new Date(dto.capturedAt) : now)) : null,
          receivedAt: now,
        };
        await tx.inspectionResult.upsert({
          where: { occurrenceId: o.id },
          create: { occurrenceId: o.id, deviceId: o.deviceId, ...data },
          update: { ...data, version: { increment: 1 } },
        });
      }
      ensureSameDay(today, businessDate(this.clock.now(), plant.timeZone));
      await tx.dailyGroupExecution.update({
        where: { id, version: dto.expectedVersion },
        data: { version: { increment: 1 } },
      });
      await audit(
        tx,
        a,
        dto.items.every((i) => i.outcome === null)
          ? "EXECUTION_RESULTS_CLEARED"
          : "EXECUTION_DRAFT_SAVED",
        id,
        {
          version: e.version,
          results: e.taskOccurrences
            .filter((o) =>
              dto.items.some(
                (i) => i.occurrenceId.toLowerCase() === o.id.toLowerCase(),
              ),
            )
            .map(occurrenceView),
        },
        { items: dto.items, version: dto.expectedVersion + 1 },
        plant.id,
      );
      if(dto.operationId)await tx.syncReceipt.create({data:{id:dto.operationId,executionId:id,actorId:a.id,requestHash}});
      const saved = await tx.dailyGroupExecution.findUniqueOrThrow({
        where: { id },
        include: executionInclude,
      });
      return this.executions.view(
        saved,
        plant.timeZone,
        this.clock.now(),
        a.id,
      );
    });
  }
  transition(
    identity: Identity,
    rawId: string,
    input: unknown,
    reopen = false,
  ) {
    const id = parse(z.uuid(), rawId),
      dto = parse(versionInput, input);
    return domainTransaction(this.db, identity, true, async (tx, a) => {
      await tx.$queryRaw`SELECT id FROM dbo.DailyGroupExecution WITH (UPDLOCK,HOLDLOCK) WHERE id=${id}`;
      const e = await tx.dailyGroupExecution.findUnique({
        where: { id },
        include: executionInclude,
      });
      if (!e) throw new NotFoundException();
      const plant = await accessiblePlant(tx, a, e.plantId),
        today = businessDate(this.clock.now(), plant.timeZone);
      assertMutable(
        e,
        a.id,
        dto.expectedVersion,
        today,
        reopen ? "READY" : "DRAFT",
      );
      if (!reopen) assertComplete(activeOccurrences(e).map(occurrenceView));
      ensureSameDay(today, businessDate(this.clock.now(), plant.timeZone));
      const transitionTime = this.clock.now();
      ensureSameDay(today, businessDate(transitionTime, plant.timeZone));
      const updated = await tx.dailyGroupExecution.update({
        where: { id, version: dto.expectedVersion },
        data: {
          state: reopen ? "DRAFT" : "READY",
          readyAt: reopen ? null : transitionTime,
          version: { increment: 1 },
        },
        include: executionInclude,
      });
      await audit(
        tx,
        a,
        reopen ? "EXECUTION_REOPENED" : "EXECUTION_READY",
        id,
        { state: e.state, version: e.version },
        { state: updated.state, version: updated.version },
        plant.id,
      );
      return this.executions.view(
        updated,
        plant.timeZone,
        this.clock.now(),
        a.id,
      );
    });
  }
}
@Controller("executions")
export class ExecutionWorkflowController {
  constructor(private readonly service: ExecutionWorkflow) {}
  @Patch(":id/results") save(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() input: unknown,
  ) {
    return this.service.save(r.identity!, id, input);
  }
  @Post(":id/complete") complete(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() input: unknown,
  ) {
    return this.service.transition(r.identity!, id, input);
  }
  @Post(":id/reopen") reopen(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() input: unknown,
  ) {
    return this.service.transition(r.identity!, id, input, true);
  }
}
