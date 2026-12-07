import { historyVisibility } from "../history-visibility";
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
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { Clock } from "../clock";
import { Database } from "../database";
import { AuthRequest, Identity } from "../auth";
import {
  domainTransaction,
  parse,
  audit,
  accessiblePlant,
} from "../domain-context";
import { requireCatalogRole } from "../catalog";
import { businessDate } from "../assignment-range";
import {
  taskInput,
  publishInput,
  previewInput,
  definitionInput,
} from "./contracts";
import { dateValue, isoDate, previewDates, versionOn, addDays } from "./calendar";
import { taskListFilters, matchesTaskFilters } from "./list-filters";
import { assertDeferrable, dueWithExceptions } from "./schedule-exceptions";
export function definitionData(input: z.infer<typeof definitionInput>) {
  return {
    ...input,
    effectiveFromDate: dateValue(input.effectiveFromDate),
    anchorDate: dateValue(input.anchorDate),
  };
}
export function ensureFuture(effective: string, today: string) {
  if (effective <= today)
    throw new ConflictException(
      "Definitions are effective from tomorrow at the earliest",
    );
}
export function ensurePublicationOrder(
  effective: string,
  latestEffective: string,
) {
  if (effective <= latestEffective)
    throw new ConflictException(
      "New revisions must follow the last published effective date",
    );
}
export function versionDto(v: Prisma.TaskVersionGetPayload<object>) {
  return {
    ...v,
    effectiveFromDate: isoDate(v.effectiveFromDate),
    anchorDate: isoDate(v.anchorDate),
  };
}
function taskResultDto(row: Prisma.TaskOccurrenceGetPayload<{include:{inspectionResult:{include:{deviceReading:true}},taskVersion:true,dailyGroupExecution:true}}>) {
  const result = row.inspectionResult!;
  return {id:result.id,inspectionId:row.dailyGroupExecution.inspectionId!,
    observedAt:(result.observedAt ?? result.receivedAt).toISOString(),businessDate:isoDate(row.businessDate),
    outcome:result.outcome!,name:row.taskVersion.name,comment:result.comment,
    value: result.outcome === "INFO" ? null : result.deviceReading?.valueHours.toString() ?? result.numericValue?.toString() ?? null,
    unit:result.outcome === "INFO" ? null : row.taskVersion.unit};
}
@Injectable()
export class TasksService {
  constructor(
    private readonly db: Database,
    private readonly clock: Clock,
  ) {}
  list(identity: Identity, rawPlant: unknown, rawPage: unknown, rawFilters: unknown = {}) {
    const plantId = parse(z.uuid(), rawPlant);
    const page = parse(
      z.coerce.number().int().positive().max(1000000),
      rawPage ?? 1,
    );
    const filters = parse(taskListFilters, rawFilters);
    const pageSize = filters.pageSize ?? 25;
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      const plant = await accessiblePlant(tx, a, plantId);
      const today = businessDate(this.clock.now(), plant.timeZone);
      const visible = await historyVisibility(tx, a, plantId, plant.timeZone, this.clock.now());
      const where: Prisma.TaskWhereInput = { plantId, ...(filters.taskGroupId ? {taskGroupId:filters.taskGroupId} : {}), ...(filters.deviceId ? {deviceId:filters.deviceId} : {}) };
      // The ordinary listing stays database-paged. Current-version and scoped-history
      // predicates are evaluated before pagination, never just on the visible page.
      const filterRows = !!(filters.search || filters.required || filters.lastCheck);
      const databaseTotal = filterRows ? undefined : await tx.task.count({where});
      const databasePage = Math.min(page, Math.max(1, Math.ceil((databaseTotal ?? 0) / pageSize)));
      const tasks = await tx.task.findMany({
          where,
          ...(filterRows ? {} : {skip:(databasePage-1)*pageSize,take:pageSize}),
          orderBy: { id: "asc" },
          include: {
            taskOccurrences: {where:{dailyGroupExecution:{...visible,inspectionId:{not:null}},inspectionResult:{outcome:{not:null}}},
              orderBy:[{inspectionResult:{observedAt:"desc"}},{id:"desc"}], take:1,
              include:{inspectionResult:{include:{deviceReading:true}}, taskVersion:true, dailyGroupExecution:true}},
            device: true,
            scheduleExceptions: {where:{requestedDate:dateValue(today)}},
            taskGroup: true,
            taskVersions: { orderBy: { revision: "desc" } },
          },
        });
      const matched = tasks.map((t) => {
          const v = t.taskVersions[0];
          if (!v) throw new ConflictException("Missing definition");
          return {
            id: t.id,
            plantId: t.plantId,
            taskGroupId: t.taskGroupId,
            deviceId: t.deviceId,
            groupName: t.taskGroup.name,
            deviceName: t.device.name,
            deviceQrCode: t.device.qrCode,
            scheduledTomorrow: t.scheduleExceptions.length > 0,
            latestVersion: versionDto(v),
            lastResult: t.taskOccurrences[0] ? taskResultDto(t.taskOccurrences[0]) : null,
            currentVersion: (() => {
              const current = versionOn(t.taskVersions, dateValue(today));
              return current ? versionDto(current) : null;
            })(),
          };
        }).filter(t => matchesTaskFilters(t, filters, today));
      const total = databaseTotal ?? matched.length;
      const selectedPage = Math.min(page, Math.max(1, Math.ceil(total / pageSize)));
      return { page: selectedPage, pageSize, total, today, timeZone:plant.timeZone,
        items: filterRows ? matched.slice((selectedPage-1)*pageSize, selectedPage*pageSize) : matched };
    });
  }
  results(identity: Identity, raw: string, rawPage: unknown) {
    const id = parse(z.uuid(),raw);
    const page = parse(z.coerce.number().int().positive().max(1000000),rawPage ?? 1);
    return domainTransaction(this.db,identity,false,async(tx,a)=>{
      const task = await tx.task.findUnique({where:{id}});
      if(!task) throw new NotFoundException();
      const plant = await accessiblePlant(tx,a,task.plantId);
      const visible = await historyVisibility(tx,a,plant.id,plant.timeZone,this.clock.now());
      const where: Prisma.TaskOccurrenceWhereInput = {taskId:id,
        dailyGroupExecution:{...visible,inspectionId:{not:null}},inspectionResult:{outcome:{not:null}}};
      const total = await tx.taskOccurrence.count({where});
      const rows = await tx.taskOccurrence.findMany({where,skip:(page-1)*25,take:25,
        orderBy:[{inspectionResult:{observedAt:"desc"}},{id:"desc"}],
        include:{inspectionResult:{include:{deviceReading:true}},taskVersion:true,dailyGroupExecution:true}});
      return {page,total,timeZone:plant.timeZone,items:rows.map(taskResultDto)};
    });
  }
  scheduleTomorrow(identity: Identity, rawId: string, input: unknown) {
    const id = parse(z.uuid(), rawId);
    const dto = parse(z.object({expectedDate:z.iso.date()}).strict(), input);
    return domainTransaction(this.db, identity, true, async(tx,a) => {
      requireCatalogRole(a);
      const task = await tx.task.findUnique({where:{id},include:{device:true,taskGroup:true,taskVersions:true}});
      if(!task) throw new NotFoundException();
      const plant = await accessiblePlant(tx,a,task.plantId);
      const today = businessDate(this.clock.now(),plant.timeZone);
      if(dto.expectedDate !== today) throw new ConflictException("DAY_CLOSED");
      const target = addDays(today,1);
      if(!z.iso.date().safeParse(target).success) throw new ConflictException("No following calendar day");
      await tx.$queryRaw`SELECT id FROM dbo.TaskGroup WITH (UPDLOCK,HOLDLOCK) WHERE id=${task.taskGroupId}`;
      const existing = await tx.taskScheduleException.findUnique({where:{taskId_requestedDate:{taskId:id,requestedDate:dateValue(today)}}});
      if(existing) return {id:existing.id,taskId:id,date:isoDate(existing.targetDate),postponed:existing.postponed};
      const version = versionOn(task.taskVersions,dateValue(target));
      if(!task.device.active || !task.taskGroup.active || !version?.enabled) throw new ConflictException("Control is not active tomorrow");
      const source = await tx.taskOccurrence.findUnique({where:{taskId_businessDate:{taskId:id,businessDate:dateValue(today)}},include:{inspectionResult:true,dailyGroupExecution:true}});
      if(source) {
        await tx.$queryRaw`SELECT id FROM dbo.DailyGroupExecution WITH (UPDLOCK,HOLDLOCK) WHERE id=${source.executionId}`;
        assertDeferrable({state:source.dailyGroupExecution.state,hasResult:source.inspectionResult !== null});
      }
      const current = versionOn(task.taskVersions,dateValue(today));
      const incoming = await tx.taskScheduleException.findMany({where:{taskId:id,targetDate:dateValue(today)}});
      const postponed = !!source || !!current && dueWithExceptions(current,dateValue(today),incoming);
      const created = await tx.taskScheduleException.create({data:{taskId:id,requestedDate:dateValue(today),targetDate:dateValue(target),postponed,sourceOccurrenceId:source?.id ?? null,createdBy:a.id}});
      // Invalidate any open editor instead of letting a stale result overwrite the move.
      if(source) await tx.dailyGroupExecution.update({where:{id:source.executionId},data:{version:{increment:1}}});
      if(today !== businessDate(this.clock.now(),plant.timeZone)) throw new ConflictException("DAY_CLOSED");
      await audit(tx,a,"TASK_SCHEDULED_TOMORROW",id,{date:today,postponed,sourceOccurrenceId:source?.id ?? null},{date:target,exceptionId:created.id,calendarUnchanged:true},plant.id);
      return {id:created.id,taskId:id,date:target,postponed};
    });
  }
  create(identity: Identity, input: unknown) {
    const dto = parse(taskInput, input);
    return domainTransaction(this.db, identity, true, async (tx, a) => {
      requireCatalogRole(a);
      const plant = await accessiblePlant(tx, a, dto.plantId);
      await tx.$queryRaw`SELECT id FROM dbo.TaskGroup WITH (UPDLOCK,HOLDLOCK) WHERE id=${dto.taskGroupId}`;
      const group = await tx.taskGroup.findFirst({
        where: { id: dto.taskGroupId, plantId: dto.plantId, active: true },
      });
      const device = await tx.device.findFirst({
        where: { id: dto.deviceId, plantId: dto.plantId, active: true },
      });
      if (!group || !device) throw new NotFoundException();
      ensureFuture(
        dto.definition.effectiveFromDate,
        businessDate(this.clock.now(), plant.timeZone),
      );
      const task = await tx.task.create({
        data: {
          plantId: dto.plantId,
          taskGroupId: group.id,
          deviceId: device.id,
        },
      });
      const version = await tx.taskVersion.create({
        data: {
          ...definitionData(dto.definition),
          taskId: task.id,
          revision: 1,
        },
      });
      await audit(
        tx,
        a,
        "TASK_CREATED",
        task.id,
        null,
        { task, version },
        plant.id,
      );
      return versionDto(version);
    });
  }
  versions(identity: Identity, raw: string) {
    const id = parse(z.uuid(), raw);
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      const task = await tx.task.findUnique({ where: { id } });
      if (!task) throw new NotFoundException();
      const plant = await accessiblePlant(tx, a, task.plantId);
      const versions = await tx.taskVersion.findMany({
        where: { taskId: id },
        orderBy: { revision: "desc" },
      });
      return {
        taskId: id,
        today: businessDate(this.clock.now(), plant.timeZone),
        timeZone: plant.timeZone,
        versions: versions.map(versionDto),
      };
    });
  }
  publish(identity: Identity, raw: string, input: unknown) {
    const id = parse(z.uuid(), raw);
    const { expectedLatestRevision, ...definition } = parse(
      publishInput,
      input,
    );
    return domainTransaction(this.db, identity, true, async (tx, a) => {
      requireCatalogRole(a);
      const task = await tx.task.findUnique({ where: { id } });
      if (!task) throw new NotFoundException();
      const plant = await accessiblePlant(tx, a, task.plantId);
      await tx.$queryRaw`SELECT id FROM dbo.TaskGroup WITH (UPDLOCK,HOLDLOCK) WHERE id=${task.taskGroupId}`;
      const latest = await tx.taskVersion.findFirst({
        where: { taskId: id },
        orderBy: { revision: "desc" },
      });
      if (!latest || latest.revision !== expectedLatestRevision)
        throw new ConflictException();
      const today = businessDate(this.clock.now(), plant.timeZone);
      const before = versionDto(latest);
      const unchanged = Object.entries(definition).every(
        ([key, value]) => before[key as keyof typeof before] === value,
      );
      if (unchanged) return before;
      ensureFuture(definition.effectiveFromDate, today);
      const correctingFuture = before.effectiveFromDate > today;
      if (correctingFuture) {
        // SQL Server uses Windows zone names. I1 uses Prague/UTC; unknown
        // mappings fail closed rather than guessing the local publication day.
        if (!["Europe/Prague", "UTC", "Etc/UTC"].includes(plant.timeZone))
          throw new ConflictException("Future correction requires a supported BPS time zone");
        if (await tx.taskOccurrence.findFirst({ where: { taskVersionId: latest.id } }))
          throw new ConflictException("This definition has already been used");
        const previous = await tx.taskVersion.findFirst({
          where: { taskId: id, revision: { lt: latest.revision } },
          orderBy: { revision: "desc" },
        });
        if (previous)
          ensurePublicationOrder(definition.effectiveFromDate, isoDate(previous.effectiveFromDate));
      } else {
        ensurePublicationOrder(definition.effectiveFromDate, before.effectiveFromDate);
      }
      const data = { ...definitionData(definition), revision: latest.revision + 1 };
      if (today !== businessDate(this.clock.now(), plant.timeZone))
        throw new ConflictException("DAY_CLOSED");
      const version = correctingFuture
        ? await tx.taskVersion.update({
            where: { id: latest.id, revision: expectedLatestRevision }, data,
          })
        : await tx.taskVersion.create({ data: { ...data, taskId: id } });
      await audit(
        tx, a,
        correctingFuture ? "TASK_FUTURE_VERSION_CORRECTED" : "TASK_VERSION_PUBLISHED",
        id, before, versionDto(version), plant.id,
      );
      // Roll the whole transaction back if the plant's local day changed.
      if (today !== businessDate(this.clock.now(), plant.timeZone))
        throw new ConflictException("DAY_CLOSED");
      return versionDto(version);
    });
  }
  preview(identity: Identity, input: unknown) {
    const dto = parse(previewInput, input);
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      requireCatalogRole(a);
      const plant = await accessiblePlant(tx, a, dto.plantId);
      return {
        dates: previewDates(
          definitionData(dto.definition),
          dto.fromDate,
          dto.toDate,
        ),
        timeZone: plant.timeZone,
        today: businessDate(this.clock.now(), plant.timeZone),
      };
    });
  }
}
@Controller("tasks")
export class TasksController {
  constructor(private readonly service: TasksService) {}
  @Get() list(
    @Req() r: AuthRequest,
    @Query("plantId") plantId: unknown,
    @Query("page") page: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    const { plantId: _plant, page: _page, ...filters } = query;
    void _plant; void _page;
    return this.service.list(r.identity!, plantId, page, filters);
  }
  @Post(":id/tomorrow") tomorrow(@Req() r: AuthRequest, @Param("id") id: string, @Body() body: unknown) {
    return this.service.scheduleTomorrow(r.identity!,id,body);
  }
  @Post() create(@Req() r: AuthRequest, @Body() b: unknown) {
    return this.service.create(r.identity!, b);
  }
  @Post("preview") preview(@Req() r: AuthRequest, @Body() b: unknown) {
    return this.service.preview(r.identity!, b);
  }
  @Get(":id/results") results(@Req() r: AuthRequest,@Param("id") id:string,@Query("page") page:unknown) {
    return this.service.results(r.identity!,id,page);
  }
  @Get(":id/versions") versions(
    @Req() r: AuthRequest,
    @Param("id") id: string,
  ) {
    return this.service.versions(r.identity!, id);
  }
  @Post(":id/versions") publish(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.publish(r.identity!, id, b);
  }
}
