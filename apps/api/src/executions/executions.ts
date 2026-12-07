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
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { Database } from "../database";
import { Clock } from "../clock";
import { AuthRequest, Identity } from "../auth";
import {
  domainTransaction,
  accessiblePlant,
  parse,
  audit,
} from "../domain-context";
import { businessDate } from "../assignment-range";
import { dateValue, isoDate } from "../tasks/calendar";
import { dueWithExceptions } from "../tasks/schedule-exceptions";
import { versionDto } from "../tasks/tasks";
import { startInput } from "./contracts";
import {
  assertStartAssignment,
  ensureSameDay,
  executionInclude,
  LoadedExecution,
  occurrenceView,
  PlanItem,
  summarize,
  activeOccurrences,
} from "./planning";
const covers = (
  a: { validFromDate: Date; validToDate: Date | null },
  date: Date,
) => a.validFromDate <= date && (!a.validToDate || date < a.validToDate);
@Injectable()
export class ExecutionsService {
  constructor(
    private readonly db: Database,
    private readonly clock: Clock,
  ) {}
  view(
    execution: LoadedExecution,
    timeZone: string,
    now: Date,
    actorId?: string,
  ) {
    const items = activeOccurrences(execution).map(occurrenceView);
    return {
      id: execution.id,
      qrRequired: execution.qrRequired ?? false,
      plantId: execution.plantId,
      taskGroupId: execution.taskGroupId,
      groupName: execution.groupName,
      performerId: execution.performerId,
      assignmentId: execution.assignmentId,
      businessDate: isoDate(execution.businessDate),
      state: execution.state,
      version: execution.version,
      startedAt: execution.startedAt.toISOString(),
      serverTime: now.toISOString(),
      timeZone,
      canEdit:
        execution.performerId === actorId &&
        execution.state !== "SUBMITTED" &&
        isoDate(execution.businessDate) === businessDate(now, timeZone),
      dayClosed:
        isoDate(execution.businessDate) !== businessDate(now, timeZone),
      summary: summarize(items),
      items,
    };
  }
  plan(identity: Identity, rawId: string, rawDate: unknown) {
    const id = parse(z.uuid(), rawId);
    const requested =
      rawDate === undefined ? undefined : parse(z.iso.date(), rawDate);
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      const plant = await accessiblePlant(tx, a, id);
      const now = this.clock.now();
      const today = businessDate(now, plant.timeZone);
      const date = requested ?? today;
      const day = dateValue(date);
      const groups = await tx.taskGroup.findMany({
        where: { plantId: id },
        orderBy: { name: "asc" },
        include: {
          taskGroupAssignments: {
            include: {
              performer: {
                include: {
                  userPlants: { where: { plantId: id, active: true } },
                },
              },
            },
          },
          tasks: {
            orderBy: { id: "asc" },
            include: {
              device: true,
              scheduleExceptions: { where: { OR: [{ requestedDate: day }, { targetDate: day }] } },
              taskVersions: {
                where: { effectiveFromDate: { lte: day } },
                orderBy: { effectiveFromDate: "desc" },
                take: 1,
              },
            },
          },
        },
      });
      const executions = await tx.dailyGroupExecution.findMany({
        where: { plantId: id, businessDate: day },
        include: executionInclude,
      });
      const qrExecutionIds = executions.filter(e => e.qrRequired && e.performerId === a.id).map(e => e.id);
      const verified = qrExecutionIds.length ? await tx.deviceVerification.findMany({
        where: { executionId: { in: qrExecutionIds }, actorId: a.id },
        select: { executionId: true, deviceId: true },
      }) : [];
      const planned = [];
      for (const group of groups) {
        const execution = executions.find((e) => e.taskGroupId === group.id);
        if (!group.active && !execution && date >= today) continue;
        const matches = group.taskGroupAssignments.filter((x) =>
          covers(x, day),
        );
        const assignment = matches.length === 1 ? matches[0] : undefined;
        if (
          a.roleCode === "OPERATOR" &&
          execution?.performerId !== a.id &&
          assignment?.performerId !== a.id &&
          !(
            date < today &&
            group.taskGroupAssignments.some(
              (x) => x.performerId === a.id && covers(x, dateValue(today)),
            )
          )
        )
          continue;
        const available =
          assignment?.performer.active &&
          (assignment.performer.roleCode === "ADMIN" ||
            assignment.performer.userPlants.length > 0);
        const status = !matches.length
          ? "UNASSIGNED"
          : matches.length > 1
            ? "AMBIGUOUS"
            : available
              ? "ASSIGNED"
              : "UNAVAILABLE";
        const items: PlanItem[] = execution
          ? activeOccurrences(execution).map(occurrenceView)
          : group.tasks.flatMap((t) => {
              const v = t.taskVersions[0];
              return (date < today || t.device.active) && v && dueWithExceptions(v, day, t.scheduleExceptions)
                ? [
                    {
                      occurrenceId: null,
                      taskId: t.id,
                      deviceId: t.deviceId,
                      deviceName: t.device.name,
                      required: v.required,
                      definition: versionDto(v),
                      result: null,
                    },
                  ]
                : [];
            });
        planned.push({
          id: group.id,
          name: execution?.groupName ?? group.name,
          active: group.active,
          assignmentStatus: status,
          performerId:
            execution?.performerId ?? assignment?.performerId ?? null,
          performerName: execution
            ? (group.taskGroupAssignments.find(
                (x) => x.id === execution.assignmentId,
              )?.performer.displayName ?? null)
            : (assignment?.performer.displayName ?? null),
          executionId: execution?.id ?? null,
          version: execution?.version ?? null,
          state: execution?.state ?? null,
          canStart:
            date === today &&
            group.active &&
            !execution &&
            status === "ASSIGNED" &&
            assignment?.performerId === a.id &&
            items.length > 0,
          qrRequired: execution ? execution.qrRequired === true : true,
          verifiedDeviceIds: execution ? verified.filter(v => v.executionId === execution.id).map(v => v.deviceId) : [],
          summary: summarize(items),
          items,
        });
      }
      return {
        plantId: id,
        date,
        today,
        serverTime: now.toISOString(),
        timeZone: plant.timeZone,
        groups: planned,
      };
    });
  }
  start(identity: Identity, rawId: string, input: unknown) {
    const id = parse(z.uuid(), rawId);
    parse(startInput, input);
    return domainTransaction(this.db, identity, true, async (tx, a) => {
      await tx.$queryRaw`SELECT id FROM dbo.TaskGroup WITH (UPDLOCK,HOLDLOCK) WHERE id=${id}`;
      const group = await tx.taskGroup.findUnique({ where: { id } });
      if (!group) throw new NotFoundException();
      const plant = await accessiblePlant(tx, a, group.plantId);
      const now = this.clock.now();
      const date = businessDate(now, plant.timeZone);
      const day = dateValue(date);
      const existing = await tx.dailyGroupExecution.findUnique({
        where: {
          taskGroupId_businessDate: { taskGroupId: id, businessDate: day },
        },
        include: executionInclude,
      });
      if (existing) {
        if (existing.performerId !== a.id) throw new ForbiddenException();
        return this.view(existing, plant.timeZone, this.clock.now(), a.id);
      }
      if (!group.active) throw new ConflictException("Group inactive");
      const assignment = assertStartAssignment(
        await tx.taskGroupAssignment.findMany({
          where: {
            taskGroupId: id,
            validFromDate: { lte: day },
            OR: [{ validToDate: null }, { validToDate: { gt: day } }],
          },
        }),
        a.id,
      );
      const tasks = await tx.task.findMany({
        where: { taskGroupId: id, plantId: plant.id, device: { active: true } },
        orderBy: { id: "asc" },
        include: {
          device: true,
          scheduleExceptions: { where: { OR: [{ requestedDate: day }, { targetDate: day }] } },
          taskVersions: {
            where: { effectiveFromDate: { lte: day } },
            orderBy: { effectiveFromDate: "desc" },
            take: 1,
          },
        },
      });
      const due = tasks.flatMap((t) => {
        const v = t.taskVersions[0];
        return v && dueWithExceptions(v, day, t.scheduleExceptions) ? [{ task: t, version: v }] : [];
      });
      if (!due.length) throw new ConflictException("No scheduled tasks");
      ensureSameDay(date, businessDate(this.clock.now(), plant.timeZone));
      // Composite parent FK fields are not accepted by Prisma's nested create
      // input. Insert flat rows inside this same locked transaction instead.
      const created = await tx.dailyGroupExecution.create({
        data: {
          plantId: plant.id,
          taskGroupId: id,
          businessDate: day,
          assignmentId: assignment.id,
          performerId: a.id,
          groupName: group.name,
          startedAt: now,
          qrRequired: true,
        },
      });
      const occurrences: Prisma.TaskOccurrenceCreateManyInput[] = due.map(
        ({ task, version }) => ({
          executionId: created.id,
          plantId: plant.id,
          taskGroupId: id,
          businessDate: day,
          taskId: task.id,
          taskVersionId: version.id,
          deviceId: task.deviceId,
          required: version.required,
          deviceName: task.device.name,
        }),
      );
      await tx.taskOccurrence.createMany({ data: occurrences });
      const execution = await tx.dailyGroupExecution.findUniqueOrThrow({
        where: { id: created.id },
        include: executionInclude,
      });
      await audit(
        tx,
        a,
        "EXECUTION_STARTED",
        execution.id,
        null,
        {
          taskGroupId: id,
          businessDate: date,
          assignmentId: assignment.id,
          occurrences: execution.taskOccurrences.map((o) => o.id),
        },
        plant.id,
      );
      return this.view(execution, plant.timeZone, this.clock.now(), a.id);
    });
  }
  detail(identity: Identity, rawId: string) {
    const id = parse(z.uuid(), rawId);
    return domainTransaction(this.db, identity, false, async (tx, a) => {
      const execution = await tx.dailyGroupExecution.findUnique({
        where: { id },
        include: executionInclude,
      });
      if (!execution) throw new NotFoundException();
      const plant = await accessiblePlant(tx, a, execution.plantId);
      const now = this.clock.now();
      if (a.roleCode === "OPERATOR" && execution.performerId !== a.id) {
        const today = dateValue(businessDate(now, plant.timeZone));
        const assignment = await tx.taskGroupAssignment.findFirst({
          where: {
            taskGroupId: execution.taskGroupId,
            performerId: a.id,
            validFromDate: { lte: today },
            OR: [{ validToDate: null }, { validToDate: { gt: today } }],
          },
        });
        if (!assignment) throw new NotFoundException();
      }
      return this.view(execution, plant.timeZone, now, a.id);
    });
  }
}
@Controller()
export class ExecutionsController {
  constructor(private readonly service: ExecutionsService) {}
  @Get("plants/:id/plan") plan(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Query("date") date: unknown,
  ) {
    return this.service.plan(r.identity!, id, date);
  }
  @Post("task-groups/:id/executions/start") start(
    @Req() r: AuthRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.service.start(r.identity!, id, body);
  }
  @Get("executions/:id") detail(
    @Req() r: AuthRequest,
    @Param("id") id: string,
  ) {
    return this.service.detail(r.identity!, id);
  }
}
