import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Database } from "../src/database";
import { AdminService } from "../src/admin";
import { CatalogService } from "../src/catalog";
import { TasksService } from "../src/tasks/tasks";
import { ExecutionsService } from "../src/executions/executions";
import { Identity } from "../src/auth";
import { addDays } from "../src/tasks/calendar";
import { businessDate } from "../src/assignment-range";
export async function verifyExecutionsSql(db: Database, identity: Identity) {
  let instant = new Date();
  const clock = { now: () => instant };
  const management = new AdminService(db);
  const catalog = new CatalogService(db);
  const tasks = new TasksService(db, clock);
  const executions = new ExecutionsService(db, clock);
  const plant = await management.createPlant(identity, {
    code: "I107",
    name: "Executions",
    timeZone: "UTC",
  });
  const group = await catalog.createGroup(identity, {
    plantId: plant.id,
    code: "G",
    name: "Original group",
  });
  const device = await catalog.createDevice(identity, {
    plantId: plant.id,
    locationId: null,
    code: "D",
    name: "Original device",
  });
  const user = await management.createUser(identity, {
    objectId: randomUUID(),
    displayName: "Performer",
    roleCode: "OPERATOR",
    plantIds: [plant.id],
  });
  const performer = { tenantId: identity.tenantId, objectId: user.objectId };
  const day = addDays(businessDate(instant, "UTC"), 1);
  const definition = {
    effectiveFromDate: day,
    enabled: true,
    name: "Original task",
    instructions: "Original instructions",
    required: true,
    valueKind: "NONE",
    unit: null,
    scale: null,
    scheduleKind: "RECURRING",
    intervalUnit: "DAY",
    intervalCount: 1,
    anchorDate: day,
  };
  const original = await tasks.create(identity, {
    plantId: plant.id,
    taskGroupId: group.id,
    deviceId: device.id,
    definition,
  });
  await tasks.create(identity, {
    plantId: plant.id,
    taskGroupId: group.id,
    deviceId: device.id,
    definition: {
      ...definition,
      name: "Optional",
      required: false,
      scheduleKind: "ONCE",
      intervalUnit: null,
      intervalCount: null,
    },
  });
  await catalog.replace(identity, group.id, {
    performerId: user.id,
    fromDate: day,
    toDate: null,
    reason: "Assign",
    expectedGroupVersion: 1,
  });
  // Verify the flat execution + occurrence insert protocol rolls back as a unit.
  const rollbackId = randomUUID();
  const auditCount = await db.auditEvent.count();
  let parentWritten = false;
  await assert.rejects(
    db.$transaction(async (tx) => {
      await tx.dailyGroupExecution.create({
        data: {
          id: rollbackId,
          plantId: plant.id,
          taskGroupId: group.id,
          businessDate: new Date(addDays(day, 5) + "T00:00:00Z"),
          assignmentId: (
            await tx.taskGroupAssignment.findFirstOrThrow({
              where: { taskGroupId: group.id },
            })
          ).id,
          performerId: user.id,
          groupName: group.name,
        },
      });
      await tx.auditEvent.create({
        data: {
          actor: user.id,
          action: "TEST_EXECUTION_ROLLBACK",
          entityId: rollbackId,
          plantId: plant.id,
        },
      });
      parentWritten = true;
      await tx.taskOccurrence.createMany({
        data: [
          {
            executionId: rollbackId,
            plantId: plant.id,
            taskGroupId: group.id,
            businessDate: new Date(addDays(day, 5) + "T00:00:00Z"),
            taskId: randomUUID(),
            taskVersionId: original.id,
            deviceId: device.id,
            required: true,
            deviceName: device.name,
          },
        ],
      });
    }),
  );
  assert.equal(
    parentWritten,
    true,
    "Failure must occur after the parent insert",
  );
  assert.equal(
    await db.dailyGroupExecution.findUnique({ where: { id: rollbackId } }),
    null,
  );
  assert.equal(
    await db.taskOccurrence.count({ where: { executionId: rollbackId } }),
    0,
  );
  assert.equal(await db.auditEvent.count(), auditCount);
  instant = new Date(day + "T12:00:00Z");
  assert.equal(
    (await executions.plan(performer, plant.id, undefined)).groups[0]?.canStart,
    true,
  );
  assert.equal(
    (await executions.plan(identity, plant.id, undefined)).groups[0]?.canStart,
    false,
  );
  await assert.rejects(executions.start(identity, group.id, {}));
  const starts = await Promise.all([
    executions.start(performer, group.id, {}),
    executions.start(performer, group.id, {}),
  ]);
  assert.equal(starts[0]!.id, starts[1]!.id);
  const started = starts[0]!;
  assert.equal(started.items.length, 2);
  assert.equal(started.summary.remainingRequired, 1);
  assert.equal(
    await db.dailyGroupExecution.count({ where: { taskGroupId: group.id } }),
    1,
  );
  assert.equal(
    await db.taskOccurrence.count({ where: { executionId: started.id } }),
    2,
  );
  await assert.rejects(
    catalog.replace(identity, group.id, {
      performerId: user.id,
      fromDate: day,
      toDate: null,
      reason: "Cannot replace a started day",
      expectedGroupVersion: 2,
    }),
  );
  await assert.rejects(db.taskVersion.update({
    where: { id: original.id }, data: { name: "Forbidden rewrite", revision: 2 },
  }));
  await tasks.publish(identity, original.taskId, {
    ...definition,
    name: "New task",
    effectiveFromDate: addDays(day, 1),
    expectedLatestRevision: 1,
  });
  await catalog.updateDevice(identity, device.id, {
    code: device.code,
    name: "Renamed device",
    locationId: null,
    active: true,
    expectedVersion: device.version,
  });
  await catalog.updateGroup(identity, group.id, {
    code: group.code,
    name: "Renamed group",
    active: true,
    expectedVersion: 2,
  });
  const frozen = await executions.detail(performer, started.id);
  assert.equal(frozen.groupName, "Original group");
  assert.equal(
    frozen.items.find((i) => i.taskId === original.taskId)?.deviceName,
    "Original device",
  );
  assert.equal(
    frozen.items.find((i) => i.taskId === original.taskId)?.definition.name,
    "Original task",
  );
  const required = frozen.items.find((i) => i.required)!;
  await db.inspectionResult.create({
    data: {
      occurrenceId: required.occurrenceId!,
      deviceId: device.id,
      outcome: "INFO",
      comment: "Machine unavailable",
    },
  });
  const documented = await executions.detail(performer, started.id);
  assert.equal(documented.summary.remainingRequired, 0);
  assert.equal(documented.summary.documented, 1);
  assert.equal(documented.summary.physicallyPerformed, 0);
  instant = new Date(addDays(day, 1) + "T12:00:00Z");
  assert.equal(
    (await executions.detail(performer, started.id)).dayClosed,
    true,
  );
  const next = await executions.start(performer, group.id, {});
  assert.notEqual(next.id, started.id);
  assert.equal(next.items.length, 1);
  assert.equal(next.items[0]?.definition.name, "New task");
  assert.equal(next.items[0]?.result, null);
  // Every role follows the same assignment gate, including the bootstrap administrator.
  const bootstrap = await db.user.findUniqueOrThrow({
    where: { tenantId_objectId: identity },
  });
  const actors = [{ id: bootstrap.id, identity }];
  for (const roleCode of [
    "OPERATOR",
    "SUPERVISOR",
    "TECHNICIAN",
    "MANAGER",
  ] as const) {
    const u = await management.createUser(identity, {
      objectId: randomUUID(),
      displayName: roleCode,
      roleCode,
      plantIds: [plant.id],
    });
    actors.push({
      id: u.id,
      identity: { tenantId: identity.tenantId, objectId: u.objectId },
    });
  }
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i]!;
    const g = await catalog.createGroup(identity, {
      plantId: plant.id,
      code: "ROLE" + i,
      name: "Role group",
    });
    await tasks.create(identity, {
      plantId: plant.id,
      taskGroupId: g.id,
      deviceId: device.id,
      definition: { ...definition, effectiveFromDate: addDays(day, 2) },
    });
    await catalog.replace(identity, g.id, {
      performerId: a.id,
      fromDate: addDays(day, 2),
      toDate: null,
      reason: "Role check",
      expectedGroupVersion: 1,
    });
    instant = new Date(addDays(day, 2) + "T12:00:00Z");
    const own = await executions.start(a.identity, g.id, {});
    assert.equal(own.performerId, a.id);
    instant = new Date(addDays(day, 1) + "T12:00:00Z");
  }
  // Actual start endpoint service against reassignment, rather than the I1-05 protocol fixture.
  const race = await catalog.createGroup(identity, {
    plantId: plant.id,
    code: "RACE107",
    name: "Race",
  });
  await tasks.create(identity, {
    plantId: plant.id,
    taskGroupId: race.id,
    deviceId: device.id,
    definition: { ...definition, effectiveFromDate: addDays(day, 2) },
  });
  await catalog.replace(identity, race.id, {
    performerId: user.id,
    fromDate: addDays(day, 2),
    toDate: null,
    reason: "Initial",
    expectedGroupVersion: 1,
  });
  instant = new Date(addDays(day, 2) + "T12:00:00Z");
  const raced = await Promise.allSettled([
    executions.start(performer, race.id, {}),
    catalog.replace(identity, race.id, {
      performerId: bootstrap.id,
      fromDate: addDays(day, 2),
      toDate: null,
      reason: "Replace",
      expectedGroupVersion: 2,
    }),
  ]);
  assert.equal(raced.filter((r) => r.status === "fulfilled").length, 1);
}
