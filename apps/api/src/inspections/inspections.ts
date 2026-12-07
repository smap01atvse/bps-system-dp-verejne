import {
  Body,
  Controller,
  Get,
  Headers,
  Injectable,
  Param,
  Post,
  Query,
  Req,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { Database } from "../database";
import { Clock } from "../clock";
import { AuthRequest, Identity } from "../auth";
import { historyVisibility } from "../history-visibility";
import {
  accessiblePlant,
  audit,
  domainTransaction,
  parse,
} from "../domain-context";
import { businessDate } from "../assignment-range";
import { dateValue, isoDate } from "../tasks/calendar";
import {
  executionInclude,
  occurrenceView,
  summarize,
  activeOccurrences,
} from "../executions/planning";
import { assertComplete, submissionHash } from "../executions/result-values";
import { ExecutionsService } from "../executions/executions";
import { readingChain } from "../readings/values";
import { readingView } from "../readings/readings";
import { historyQuery, submissionInput } from "./contracts";
const inspectionInclude = {
  dailyGroupExecutions: {
    include: executionInclude,
    orderBy: { id: "asc" as const },
  },
} satisfies Prisma.InspectionInclude;
type Report = Prisma.InspectionGetPayload<{
  include: typeof inspectionInclude;
}>;
@Injectable()
export class InspectionsService {
  constructor(
    private readonly db: Database,
    private readonly clock: Clock,
    private readonly executions: ExecutionsService,
  ) {}
  async submit(
    identity: Identity,
    rawId: string,
    key: unknown,
    input: unknown,
  ) {
    const plantId = parse(z.uuid(), rawId),
      submissionKey = parse(z.uuid(), key),
      dto = parse(submissionInput, input);
    try {
      return await domainTransaction(this.db, identity, true, async (tx, a) => {
        const plant = await accessiblePlant(tx, a, plantId);
        const hash = submissionHash(plant.id, dto.businessDate, dto.executions);
        const existing = await tx.inspection.findUnique({
          where: {
            performerId_submissionKey: { performerId: a.id, submissionKey },
          },
        });
        if (existing) {
          if (existing.plantId !== plant.id || existing.requestHash !== hash)
            throw new ConflictException(
              "Idempotency key reused with different input",
            );
          return {
            id: existing.id,
            submittedAt: existing.submittedAt.toISOString(),
          };
        }
        const selected = [];
        for (const command of [...dto.executions].sort((x, y) =>
          x.id.toLowerCase().localeCompare(y.id.toLowerCase()),
        )) {
          const id = command.id;
          await tx.$queryRaw`SELECT id FROM dbo.DailyGroupExecution WITH (UPDLOCK,HOLDLOCK) WHERE id=${id}`;
          const e = await tx.dailyGroupExecution.findUnique({
            where: { id },
            include: executionInclude,
          });
          if (!e || e.plantId !== plant.id) throw new NotFoundException();
          if (e.performerId !== a.id) throw new ForbiddenException();
          if (
            e.version !== command.expectedVersion ||
            e.state !== "READY" ||
            e.inspectionId ||
            isoDate(e.businessDate) !== dto.businessDate ||
            !e.readyAt ||
            businessDate(e.readyAt, plant.timeZone) !== dto.businessDate
          )
            throw new ConflictException(
              "Only the selected completed executions may be submitted",
            );
          assertComplete(activeOccurrences(e).map(occurrenceView));
          selected.push(e);
        }
        const user = await tx.user.findUniqueOrThrow({ where: { id: a.id } });
        const submittedAt = this.clock.now();
        if (selected.some((e) => e.readyAt! > submittedAt))
          throw new ConflictException("Server time precedes completion");
        const report = await tx.inspection.create({
          data: {
            plantId: plant.id,
            plantName: plant.name,
            timeZone: plant.timeZone,
            performerName: user.displayName,
            performerEmail: identity.email ?? null,
            performerId: a.id,
            businessDate: dateValue(dto.businessDate),
            submissionKey,
            requestHash: hash,
            submittedAt,
          },
        });
        for (const e of selected)
          await tx.dailyGroupExecution.update({
            where: { id: e.id, version: e.version },
            data: {
              inspectionId: report.id,
              state: "SUBMITTED",
              version: { increment: 1 },
            },
          });
        await audit(
          tx,
          a,
          "INSPECTION_SUBMITTED",
          report.id,
          null,
          {
            executionIds: selected.map((e) => e.id),
            businessDate: dto.businessDate,
          },
          plant.id,
        );
        return { id: report.id, submittedAt: report.submittedAt.toISOString() };
      });
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      // A unique conflict can be a committed response lost to a concurrent request.
      // Re-authorise and compare the canonical payload in a fresh transaction.
      const replay = await domainTransaction(
        this.db,
        identity,
        false,
        async (tx, a) => {
          const plant = await accessiblePlant(tx, a, plantId);
          const existing = await tx.inspection.findUnique({
            where: {
              performerId_submissionKey: { performerId: a.id, submissionKey },
            },
          });
          return existing &&
            existing.plantId === plant.id &&
            existing.requestHash ===
              submissionHash(plant.id, dto.businessDate, dto.executions)
            ? {
                id: existing.id,
                submittedAt: existing.submittedAt.toISOString(),
              }
            : null;
        },
      );
      if (replay) return replay;
      throw error;
    }
  }
  private summary(r: Report) {
    const groups = r.dailyGroupExecutions;
    return {
      id: r.id,
      plantId: r.plantId,
      plantName: r.plantName,
      timeZone: r.timeZone,
      performerId: r.performerId,
      performerName: r.performerName,
      performerEmail: r.performerEmail,
      businessDate: isoDate(r.businessDate),
      submittedAt: r.submittedAt.toISOString(),
      late: businessDate(r.submittedAt, r.timeZone) > isoDate(r.businessDate),
      visibleGroups: groups.length,
      summary: summarize(
        groups.flatMap((e) => activeOccurrences(e).map(occurrenceView)),
      ),
    };
  }
  list(identity: Identity, input: unknown) {
    const q = parse(historyQuery, input),
      page = q.page ?? 1;
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      const plant = await accessiblePlant(tx, a, q.plantId),
        visible = await historyVisibility(tx, a, plant.id, plant.timeZone, this.clock.now());
      const where: Prisma.InspectionWhereInput = {
        plantId: plant.id,
        businessDate: {
          gte: q.fromDate ? dateValue(q.fromDate) : undefined,
          lte: q.toDate ? dateValue(q.toDate) : undefined,
        },
        dailyGroupExecutions: { some: visible },
      };
      const total = await tx.inspection.count({ where });
      const rows = await tx.inspection.findMany({
        where,
        skip: (page - 1) * 25,
        take: 25,
        orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
        include: {
          dailyGroupExecutions: {
            ...inspectionInclude.dailyGroupExecutions,
            where: visible,
          },
        },
      });
      const reviews=await tx.reportReview.findMany({where:{inspectionId:{in:rows.map(r=>r.id)}},orderBy:{revision:"desc"},select:{inspectionId:true,state:true}});
      return { page, total, items: rows.map((r) => ({...this.summary(r),reviewState:reviews.find(x=>x.inspectionId===r.id)?.state??"PENDING"})) };
    });
  }
  detail(identity: Identity, rawId: string) {
    const id = parse(z.uuid(), rawId);
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      const report = await tx.inspection.findUnique({ where: { id } });
      if (!report) throw new NotFoundException();
      const plant = await accessiblePlant(tx, a, report.plantId),
        visible = await historyVisibility(tx, a, plant.id, plant.timeZone, this.clock.now());
      const r = await tx.inspection.findFirst({
        where: { id, dailyGroupExecutions: { some: visible } },
        include: {
          dailyGroupExecutions: {
            ...inspectionInclude.dailyGroupExecutions,
            where: visible,
          },
        },
      });
      if (!r) throw new NotFoundException();
      const readings = r.dailyGroupExecutions.flatMap((e) =>
        e.taskOccurrences.flatMap((o) =>
          o.inspectionResult?.deviceReading
            ? [o.inspectionResult.deviceReading]
            : [],
        ),
      );
      const rows = await tx.deviceReading.findMany({
        where: {
          deviceId: { in: [...new Set(readings.map((r) => r.deviceId))] },
        },
      });
      return {
        ...this.summary(r),
        timeZone: r.timeZone,
        groups: r.dailyGroupExecutions.map((e) =>
          this.executions.view(e, r.timeZone, this.clock.now(), a.id),
        ),
        readingCorrections: readings.map((original) => {
          const chain = readingChain(original, rows);
          return {
            readingId: original.id,
            original: readingView(original),
            effective: readingView(chain.at(-1)!),
            corrections: chain.slice(1).map(readingView),
          };
        }),
      };
    });
  }
}
@Controller()
export class InspectionsController {
  constructor(private readonly service: InspectionsService) {}
  @Post("plants/:id/inspections") submit(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Headers("idempotency-key") key: unknown,
    @Body() input: unknown,
  ) {
    return this.service.submit(r.identity!, id, key, input);
  }
  @Get("inspections") list(@Req() r: AuthRequest, @Query() q: unknown) {
    return this.service.list(r.identity!, q);
  }
  @Get("inspections/:id") detail(
    @Req() r: AuthRequest,
    @Param("id") id: string,
  ) {
    return this.service.detail(r.identity!, id);
  }
}
