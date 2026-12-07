import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Database } from "../src/database";
import { AdminService } from "../src/admin";
import { CatalogService } from "../src/catalog";
import { TasksService } from "../src/tasks/tasks";
import { Identity } from "../src/auth";
import { Clock } from "../src/clock";
import { businessDate } from "../src/assignment-range";
import { addDays } from "../src/tasks/calendar";
export async function verifyTasksSql(db: Database, identity: Identity) {
  const admin = new AdminService(db);
  const catalog = new CatalogService(db);
  const clock = new Clock();
  const tasks = new TasksService(db, clock);
  const plant = await admin.createPlant(identity, {
    code: "I106",
    name: "Tasks",
    timeZone: "Europe/Prague",
  });
  const other = await admin.createPlant(identity, {
    code: "I106OTHER",
    name: "Other",
    timeZone: "UTC",
  });
  const group = await catalog.createGroup(identity, {
    plantId: plant.id,
    code: "G",
    name: "Group",
  });
  const device = await catalog.createDevice(identity, {
    plantId: plant.id,
    locationId: null,
    code: "D",
    name: "Device",
  });
  const foreignDevice = await catalog.createDevice(identity, {
    plantId: other.id,
    locationId: null,
    code: "D",
    name: "Foreign",
  });
  const today = businessDate(clock.now(), plant.timeZone);
  const tomorrow = addDays(today, 1);
  const definition = {
    effectiveFromDate: tomorrow,
    enabled: true,
    name: "Task",
    instructions: "Inspect",
    required: true,
    valueKind: "NONE",
    unit: null,
    scale: null,
    scheduleKind: "RECURRING",
    intervalUnit: "DAY",
    intervalCount: 1,
    anchorDate: tomorrow,
  };
  const dto = {
    plantId: plant.id,
    taskGroupId: group.id,
    deviceId: device.id,
    definition,
  };
  await assert.rejects(
    tasks.create(identity, { ...dto, deviceId: foreignDevice.id }),
  );
  await assert.rejects(
    tasks.create(identity, {
      ...dto,
      definition: { ...definition, effectiveFromDate: today },
    }),
  );
  const ordinary = await admin.createUser(identity, {
    objectId: randomUUID(),
    displayName: "Operator",
    roleCode: "OPERATOR",
    plantIds: [plant.id],
  });
  const operator = { tenantId: identity.tenantId, objectId: ordinary.objectId };
  await assert.rejects(tasks.create(operator, dto));
  await assert.rejects(tasks.list(operator, other.id, 1));
  const first = await tasks.create(identity, dto);
  assert.equal(first.revision, 1);
  await assert.rejects(
    db.taskVersion.update({
      where: { id: first.id },
      data: { name: "Rewrite" },
    }),
  );
  await assert.rejects(
    db.task.update({
      where: { id: first.taskId },
      data: { deviceId: foreignDevice.id },
    }),
  );
  const attempts = await Promise.allSettled([
    tasks.publish(identity, first.taskId, {
      ...definition,
      effectiveFromDate: addDays(today, 2),
      name: "A",
      expectedLatestRevision: 1,
    }),
    tasks.publish(identity, first.taskId, {
      ...definition,
      effectiveFromDate: addDays(today, 3),
      name: "B",
      expectedLatestRevision: 1,
    }),
  ]);
  assert.equal(attempts.filter((a) => a.status === "fulfilled").length, 1);
  const history = await tasks.versions(identity, first.taskId);
  assert.equal(history.versions.length, 1);
  assert.equal(history.versions[0]?.id, first.id);
  const winning = history.versions[0]!;
  const unchangedAuditCount = await db.auditEvent.count();
  const same = await tasks.publish(identity, first.taskId, {
    ...definition, name: winning.name, effectiveFromDate: winning.effectiveFromDate,
    expectedLatestRevision: 2,
  });
  assert.equal(same.revision, 2);
  assert.equal(await db.auditEvent.count(), unchangedAuditCount);
  const corrected = await tasks.publish(identity, first.taskId, {
    ...definition, name: "Corrected", expectedLatestRevision: 2,
  });
  assert.equal(corrected.id, first.id);
  assert.equal(corrected.effectiveFromDate, tomorrow);
  assert.equal(corrected.revision, 3);
  const event = await db.auditEvent.findFirst({where:{entityId:first.taskId,action:"TASK_FUTURE_VERSION_CORRECTED"},orderBy:{occurredAt:"desc"}});
  assert.ok(event?.beforeJson && event?.afterJson);
  // Both row IDs and delete protection remain enforced for direct SQL writes.
  await assert.rejects(db.taskVersion.delete({where:{id:first.id}}));
  await assert.rejects(db.taskVersion.update({where:{id:first.id},data:{effectiveFromDate:new Date(today+"T00:00:00Z"),revision:4}}));
  const audits = await db.auditEvent.count();
  await assert.rejects(
    tasks.publish(identity, first.taskId, {
      ...definition,
      expectedLatestRevision: 2,
    }),
  );
  assert.equal(
    await db.auditEvent.count(),
    audits,
    "Stale correction rolls back audit",
  );
  const page = await tasks.list(identity, plant.id, 1);
  assert.equal(page.total, 1);
  assert.equal(page.items[0]?.currentVersion,null);
  assert.equal(page.items[0]?.latestVersion.revision, 3);
}
