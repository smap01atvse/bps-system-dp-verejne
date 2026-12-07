import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Database } from "../src/database";
import { Identity } from "../src/auth";
import { AdminService } from "../src/admin";
import { CatalogService } from "../src/catalog";
import { TasksService } from "../src/tasks/tasks";
import { ExecutionsService } from "../src/executions/executions";
import { ExecutionWorkflow } from "../src/executions/workflow";
import { InspectionsService } from "../src/inspections/inspections";
import { ReadingsService } from "../src/readings/readings";
import { businessDate } from "../src/assignment-range";
import { addDays } from "../src/tasks/calendar";
/** Runs only inside the explicitly isolated, migrated SQL suite. No implicit skips. */
export async function verifyWorkflowSql(db: Database, admin: Identity) {
  let instant = new Date();
  const clock = { now: () => instant };
  const management = new AdminService(db),
    catalog = new CatalogService(db),
    tasks = new TasksService(db, clock),
    executions = new ExecutionsService(db, clock),
    readings = new ReadingsService(db, clock),
    workflow = new ExecutionWorkflow(db, clock, readings, executions),
    inspections = new InspectionsService(db, clock, executions);
  const plant = await management.createPlant(admin, {
    code: "I109",
    name: "Snapshot BPS",
    timeZone: "Europe/Prague",
  });
  const day = addDays(businessDate(instant, plant.timeZone), 1);
  const definition = {
    effectiveFromDate: day,
    enabled: true,
    name: "Snapshot task",
    instructions: "Snapshot instructions",
    required: true,
    valueKind: "NONE",
    unit: null,
    scale: null,
    scheduleKind: "RECURRING",
    intervalUnit: "DAY",
    intervalCount: 1,
    anchorDate: day,
  };
  const user = await management.createUser(admin, {
    objectId: randomUUID(),
    displayName: "Snapshot performer",
    roleCode: "OPERATOR",
    plantIds: [plant.id],
  });
  const performer = { tenantId: admin.tenantId, objectId: user.objectId, email:"operator@example.invalid" };
  const other = await management.createUser(admin, {
    objectId: randomUUID(),
    displayName: "Other",
    roleCode: "OPERATOR",
    plantIds: [plant.id],
  });
  const otherIdentity = { tenantId: admin.tenantId, objectId: other.objectId };
  const device = await catalog.createDevice(admin, {
    plantId: plant.id,
    locationId: null,
    code: "D",
    name: "Snapshot device",
  });
  async function group(
    code: string,
    kind = "NONE",
    actor = user.id,
    optional = false,
  ) {
    const g = await catalog.createGroup(admin, {
      plantId: plant.id,
      code,
      name: "Snapshot group " + code,
    });
    await tasks.create(admin, {
      plantId: plant.id,
      taskGroupId: g.id,
      deviceId: device.id,
      definition: {
        ...definition,
        valueKind: kind,
        unit: kind === "HOURS" ? "h" : null,
        scale: kind === "HOURS" ? 1 : kind === "NUMBER" ? 2 : null,
      },
    });
    if (optional)
      await tasks.create(admin, {
        plantId: plant.id,
        taskGroupId: g.id,
        deviceId: device.id,
        definition: { ...definition, name: "Optional", required: false },
      });
    await catalog.replace(admin, g.id, {
      performerId: actor,
      fromDate: day,
      toDate: null,
      reason: "Test assignment",
      expectedGroupVersion: 1,
    });
    return g;
  }
  const g1 = await group("A", "NONE", user.id, true),
    g2 = await group("B", "HOURS"),
    g3 = await group("C", "NUMBER"),
    g4 = await group("D"),
    g5 = await group("E");
  const raceGroup = await group("RACEWF");
  instant = new Date(day + "T12:00:00Z");
  let a = await executions.start(performer, g1.id, {}),
    b = await executions.start(performer, g2.id, {}),
    c = await executions.start(performer, g3.id, {}),
    d = await executions.start(performer, g4.id, {});
  const e = await executions.start(performer, g5.id, {});
  const command = (
    run: typeof a,
    outcome = "OK",
    comment: string | null = null,
    numericValue: string | null = null,
  ) => ({
    expectedVersion: run.version,
    items: [
      {
        occurrenceId: run.items.find((i) => i.required)!.occurrenceId!,
        outcome,
        comment,
        numericValue,
      },
    ],
  });
  await assert.rejects(
    workflow.transition(performer, a.id, { expectedVersion: a.version }),
  );
  for (const outcome of ["MINOR", "MAJOR", "INFO"])
    await assert.rejects(
      // DTO validation throws before save returns a Promise.
      async () => workflow.save(performer, a.id, command(a, outcome, " \n ")),
      { name: "BadRequestException", message: "Invalid input" },
    );
  await assert.rejects(workflow.save(admin, a.id, command(a)));
  await assert.rejects(workflow.save(otherIdentity, a.id, command(a)));
  a = await workflow.save(
    performer,
    a.id,
    command(a, "INFO", "Machine unavailable"),
  );
  assert.equal(a.summary.documented, 1);
  assert.equal(a.summary.physicallyPerformed, 0);
  assert.equal(a.summary.remainingRequired, 0);
  // Optimistic concurrency: two clients start with the same expectedVersion.
  const concurrent = await Promise.allSettled([
    workflow.save(performer, a.id, command(a, "INFO", "First")),
    workflow.save(performer, a.id, command(a, "INFO", "Second")),
  ]);
  assert.equal(concurrent.filter((x) => x.status === "fulfilled").length, 1);
  a = await executions.detail(performer, a.id);
  a = await workflow.transition(performer, a.id, {
    expectedVersion: a.version,
  });
  const beforeReady = a.version;
  await assert.rejects(workflow.save(performer, a.id, command(a)));
  a = await workflow.transition(
    performer,
    a.id,
    { expectedVersion: a.version },
    true,
  );
  assert.equal(a.version, beforeReady + 1);
  assert.equal(a.items.find((i) => i.required)?.result?.outcome, "INFO");
  a = await workflow.transition(performer, a.id, {
    expectedVersion: a.version,
  });
  const operationId = randomUUID();
  const hours = {
    ...command(b),
    items: [
      { ...command(b).items[0]!, reading: { operationId, valueHours: "15.5" } },
    ],
  };
  // Inject a failure AFTER SQL reading/result writes: real transaction must roll back both plus audit.
  const failingDb = new Proxy(db, {
    get(target, key) {
      if (key === "$transaction")
        return (
          fn: (tx: Prisma.TransactionClient) => Promise<unknown>,
          options: {
            maxWait?: number;
            timeout?: number;
            isolationLevel?: Prisma.TransactionIsolationLevel;
          },
        ) =>
          target.$transaction(
            (tx) =>
              fn(
                new Proxy(tx, {
                  get(t, k) {
                    if (k === "auditEvent")
                      return {
                        ...t.auditEvent,
                        create: async (args: Prisma.AuditEventCreateArgs) => {
                          if (
                            [
                              "EXECUTION_DRAFT_SAVED",
                              "INSPECTION_SUBMITTED",
                            ].includes(args.data.action)
                          )
                            throw new Error("Injected audit outage");
                          return t.auditEvent.create(args);
                        },
                      };
                    return Reflect.get(t, k);
                  },
                }),
              ),
            options,
          );
      return Reflect.get(target, key);
    },
  });
  const failedWorkflow = new ExecutionWorkflow(
    failingDb,
    clock,
    readings,
    executions,
  );
  const auditCount = await db.auditEvent.count();
  await assert.rejects(failedWorkflow.save(performer, b.id, hours));
  assert.equal(
    await db.deviceReading.count({
      where: { recordedBy: user.id, operationId },
    }),
    0,
  );
  assert.equal(
    await db.inspectionResult.count({
      where: { occurrenceId: hours.items[0]!.occurrenceId },
    }),
    0,
  );
  assert.equal((await executions.detail(performer, b.id)).version, b.version);
  assert.equal(await db.auditEvent.count(), auditCount);
  b = await workflow.save(performer, b.id, hours);
  const readingId = b.items[0]!.result!.readingId!;
  assert.equal(b.items[0]!.result!.numericValue, null);
  assert.equal(b.items[0]!.result!.reading!.valueHours, "15.5");
  b = await workflow.save(performer, b.id, {
    expectedVersion: b.version,
    items: [
      {
        occurrenceId: b.items[0]!.occurrenceId!,
        outcome: "MINOR",
        comment: "Check bearing",
        numericValue: null,
        readingId,
      },
    ],
  });
  assert.equal(
    await db.deviceReading.count({ where: { deviceId: device.id } }),
    1,
    "Comment edit must not append another reading",
  );
  b = await workflow.transition(performer, b.id, {
    expectedVersion: b.version,
  });
  await assert.rejects(
    workflow.save(performer, c.id, command(c, "OK", null, "1.234")),
  );
  c = await workflow.save(
    performer,
    c.id,
    command(c, "MAJOR", "Seal damaged", "2.50"),
  );
  c = await workflow.transition(performer, c.id, {
    expectedVersion: c.version,
  });
  // An invalid group in a batch must not submit the valid READY group.
  const submissionsBefore = await db.inspection.count();
  await assert.rejects(
    inspections.submit(performer, plant.id, randomUUID(), {
      businessDate: day,
      executions: [
        { id: a.id, expectedVersion: a.version },
        { id: d.id, expectedVersion: d.version },
      ],
    }),
  );
  assert.equal(await db.inspection.count(), submissionsBefore);
  assert.equal((await executions.detail(performer, a.id)).state, "READY");
  const payload = {
      businessDate: day,
      executions: [
        { id: a.id, expectedVersion: a.version },
        { id: b.id, expectedVersion: b.version },
      ],
    },
    key = randomUUID();
  const failedInspections = new InspectionsService(
    failingDb,
    clock,
    executions,
  );
  await assert.rejects(
    failedInspections.submit(performer, plant.id, key, payload),
  );
  assert.equal(await db.inspection.count(), submissionsBefore);
  assert.equal((await executions.detail(performer, b.id)).state, "READY");
  const replies = await Promise.all([
    inspections.submit(performer, plant.id, key, payload),
    inspections.submit(performer, plant.id, key.toUpperCase(), {
      ...payload,
      executions: [...payload.executions]
        .reverse()
        .map((x) => ({ ...x, id: x.id.toUpperCase() })),
    }),
  ]);
  assert.equal(replies[0]!.id, replies[1]!.id);
  await assert.rejects(
    inspections.submit(performer, plant.id, key, {
      ...payload,
      executions: payload.executions.slice(0, 1),
    }),
  );
  await assert.rejects(
    inspections.submit(performer, plant.id, randomUUID(), payload),
  );
  await assert.rejects(
    workflow.transition(
      performer,
      a.id,
      { expectedVersion: a.version + 1 },
      true,
    ),
  );
  const competingPayload = {
    businessDate: day,
    executions: [{ id: c.id, expectedVersion: c.version }],
  };
  const competing = await Promise.allSettled([
    inspections.submit(performer, plant.id, randomUUID(), competingPayload),
    inspections.submit(performer, plant.id, randomUUID(), competingPayload),
  ]);
  const winners = competing.filter((r) => r.status === "fulfilled");
  assert.equal(winners.length, 1);
  assert.notEqual(winners[0]!.value.id, replies[0]!.id);
  // Original SQL records remain frozen even on an owner connection.
  const occurrence = a.items.find((i) => i.required)!;
  await assert.rejects(
    db.inspectionResult.update({
      where: { occurrenceId: occurrence.occurrenceId! },
      data: { comment: "Rewrite original" },
    }),
  );
  await assert.rejects(
    db.taskOccurrence.update({
      where: { id: occurrence.occurrenceId! },
      data: { deviceName: "Rewrite" },
    }),
  );
  await assert.rejects(
    db.inspection.update({
      where: { id: replies[0]!.id },
      data: { performerName: "Rewrite" },
    }),
  );
  // Rename current catalog/definitions, then append a correction independently.
  await catalog.updateDevice(admin, device.id, {
    code: device.code,
    name: "Renamed",
    active: true,
    locationId: null,
    expectedVersion: 1,
  });
  await catalog.updateGroup(admin, g1.id, {
    code: g1.code,
    name: "Renamed",
    active: true,
    expectedVersion: 2,
  });
  await tasks.publish(admin, occurrence.taskId, {
    ...definition,
    effectiveFromDate: addDays(day, 1),
    name: "Renamed task",
    instructions: "New instructions",
    expectedLatestRevision: 1,
  });
  await management.updatePlant(admin, plant.id, {
    code: plant.code,
    name: "Renamed BPS",
    timeZone: plant.timeZone,
    active: true,
    expectedVersion: 1,
  });
  await management.updateUser(admin, user.id, {
    displayName: "Renamed performer",
    roleCode: "OPERATOR",
    active: true,
    expectedVersion: 1,
  });
  instant = new Date(day + "T13:00:00Z");
  const correction = await readings.correct(admin, readingId, {
    operationId: randomUUID(),
    valueHours: "16.0",
    reason: "Transcription correction",
  });
  const detail = await inspections.detail(performer, replies[0]!.id);
  assert.equal(detail.performerEmail,"operator@example.invalid");
  assert.equal((await inspections.detail({...performer,email:"changed@example.invalid"},replies[0]!.id)).performerEmail,"operator@example.invalid");
  const taskId = a.items.find(i=>i.required)!.taskId;
  const resultHistory = await tasks.results(performer,taskId,1);
  assert.equal(resultHistory.total,1);
  assert.equal(resultHistory.items[0]!.outcome,"INFO");
  const taskList = await tasks.list(performer,plant.id,1);
  assert.equal(taskList.items.find(t=>t.id===taskId)!.lastResult!.id,resultHistory.items[0]!.id);
  assert.equal((await tasks.results(otherIdentity,taskId,1)).total,0);
  assert.equal((await tasks.list(otherIdentity,plant.id,1)).items.find(t=>t.id===taskId)!.lastResult,null);
  assert.equal(detail.groups.length, 2);
  assert.equal(detail.plantName, "Snapshot BPS");
  assert.equal(detail.performerName, "Snapshot performer");
  assert.equal(
    detail.groups
      .flatMap((g) => g.items)
      .find((i) => i.taskId === occurrence.taskId)!.deviceName,
    "Snapshot device",
  );
  assert.equal(
    detail.groups.find((g) => g.id === a.id)!.groupName,
    "Snapshot group A",
  );
  assert.equal(
    detail.groups
      .flatMap((g) => g.items)
      .find((i) => i.taskId === occurrence.taskId)!.definition.instructions,
    "Snapshot instructions",
  );
  assert.equal(detail.readingCorrections[0]!.original.valueHours, "15.5");
  assert.equal(detail.readingCorrections[0]!.effective.id, correction.id);
  assert.equal(
    (await inspections.list(performer, { plantId: plant.id })).total,
    2,
  );
  assert.equal(
    (await inspections.list(otherIdentity, { plantId: plant.id })).total,
    0,
  );
  await assert.rejects(inspections.detail(otherIdentity, replies[0]!.id));
  // Operator may see only currently assigned groups, even inside a mixed report.
  await db.taskGroupAssignment.updateMany({
    where: { taskGroupId: g1.id },
    data: { validToDate: new Date(addDays(day, 1) + "T00:00:00Z") },
  });
  await db.taskGroupAssignment.create({
    data: {
      plantId: plant.id,
      taskGroupId: g1.id,
      performerId: other.id,
      createdBy: (
        await db.user.findUniqueOrThrow({ where: { tenantId_objectId: admin } })
      ).id,
      validFromDate: new Date(addDays(day, 1) + "T00:00:00Z"),
    },
  });
  d = await workflow.save(performer, d.id, command(d));
  d = await workflow.transition(performer, d.id, {
    expectedVersion: d.version,
  });
  // Prague local midnight, not UTC midnight, closes draft and READY reopen.
  instant = new Date(day + "T23:00:00Z");
  await assert.rejects(workflow.save(performer, e.id, command(e)));
  await assert.rejects(
    workflow.transition(performer, d.id, { expectedVersion: d.version }, true),
  );
  const late = await inspections.submit(performer, plant.id, randomUUID(), {
    businessDate: day,
    executions: [{ id: d.id, expectedVersion: d.version }],
  });
  assert.equal((await inspections.detail(performer, late.id)).late, true);
  const partial = await inspections.detail(otherIdentity, replies[0]!.id);
  assert.equal(partial.groups.length, 1);
  assert.equal(partial.groups[0]!.id, a.id);
  assert.equal(partial.readingCorrections.length, 0);
  assert.equal(partial.summary.total, a.items.length);
  // Pagination is performed in SQL, with deterministic order and business-date filters.
  for (let n = 1; n <= 24; n++) {
    instant = new Date(addDays(day, n) + "T12:00:00Z");
    const started = await executions.start(performer, g4.id, {});
    const saved = await workflow.save(performer, started.id, command(started));
    const ready = await workflow.transition(performer, started.id, {
      expectedVersion: saved.version,
    });
    await inspections.submit(performer, plant.id, randomUUID(), {
      businessDate: addDays(day, n),
      executions: [{ id: ready.id, expectedVersion: ready.version }],
    });
  }
  const page1 = await inspections.list(performer, {
      plantId: plant.id,
      page: 1,
    }),
    page2 = await inspections.list(performer, { plantId: plant.id, page: 2 });
  assert.equal(page1.total, 27);
  assert.equal(page1.items.length, 25);
  assert.equal(page2.items.length, 2);
  assert.ok(page2.items.every((x) => !page1.items.some((y) => x.id === y.id)));
  assert.equal(
    (
      await inspections.list(performer, {
        plantId: plant.id,
        fromDate: day,
        toDate: day,
      })
    ).total,
    3,
  );
  // Same-version save vs complete, then reopen vs submit: exactly one state-changing request wins.
  instant = new Date(day + "T16:00:00Z");
  let raced = await executions.start(performer, raceGroup.id, {});
  raced = await workflow.save(performer, raced.id, command(raced));
  const finishRace = await Promise.allSettled([
    workflow.transition(performer, raced.id, {
      expectedVersion: raced.version,
    }),
    workflow.save(
      performer,
      raced.id,
      command(raced, "INFO", "Concurrent edit"),
    ),
  ]);
  assert.equal(finishRace.filter((x) => x.status === "fulfilled").length, 1);
  raced = await executions.detail(performer, raced.id);
  if (raced.state === "DRAFT")
    raced = await workflow.transition(performer, raced.id, {
      expectedVersion: raced.version,
    });
  const reportCount = await db.inspection.count();
  const reopenRace = await Promise.allSettled([
    workflow.transition(
      performer,
      raced.id,
      { expectedVersion: raced.version },
      true,
    ),
    inspections.submit(performer, plant.id, randomUUID(), {
      businessDate: day,
      executions: [{ id: raced.id, expectedVersion: raced.version }],
    }),
  ]);
  assert.equal(reopenRace.filter((x) => x.status === "fulfilled").length, 1);
  const raceFinal = await executions.detail(performer, raced.id);
  assert.equal(
    await db.inspection.count(),
    reportCount + (raceFinal.state === "SUBMITTED" ? 1 : 0),
  );
  const foreignPlant = await management.createPlant(admin, {
    code: "I109OTHER",
    name: "Foreign BPS",
    timeZone: "UTC",
  });
  await assert.rejects(
    inspections.list(performer, { plantId: foreignPlant.id }),
  );
  await assert.rejects(
    inspections.submit(performer, foreignPlant.id, randomUUID(), payload),
  );
  // Revoked membership also denies idempotent replay and history.
  await management.membership(admin, user.id, plant.id, {
    active: false,
    expectedVersion: 2,
  });
  await assert.rejects(inspections.submit(performer, plant.id, key, payload));
  await assert.rejects(inspections.detail(performer, replies[0]!.id));
  await assert.rejects(inspections.list(performer, { plantId: plant.id }));
  await assert.rejects(tasks.results(performer,taskId,1));
  // All five global roles may execute only their own assignments.
  const bootstrap = await db.user.findUniqueOrThrow({
    where: { tenantId_objectId: admin },
  });
  const actors = [{ id: bootstrap.id, identity: admin }];
  for (const roleCode of [
    "OPERATOR",
    "SUPERVISOR",
    "TECHNICIAN",
    "MANAGER",
  ] as const) {
    const u = await management.createUser(admin, {
      objectId: randomUUID(),
      displayName: roleCode,
      roleCode,
      plantIds: [plant.id],
    });
    actors.push({
      id: u.id,
      identity: { tenantId: admin.tenantId, objectId: u.objectId },
    });
  }
  // Definitions are published from the preceding clock day, never into the current day.
  instant = new Date();
  for (let i = 0; i < actors.length; i++) {
    const actor = actors[i]!;
    const g = await group("ROLE109" + i, "NONE", actor.id);
    instant = new Date(day + "T12:00:00Z");
    const started = await executions.start(actor.identity, g.id, {});
    const saved = await workflow.save(
      actor.identity,
      started.id,
      command(started),
    );
    const ready = await workflow.transition(actor.identity, started.id, {
      expectedVersion: saved.version,
    });
    await inspections.submit(actor.identity, plant.id, randomUUID(), {
      businessDate: day,
      executions: [{ id: ready.id, expectedVersion: ready.version }],
    });
    instant = new Date();
  }
}
