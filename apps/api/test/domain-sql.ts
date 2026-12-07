import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Database } from "../src/database";
import { AdminService } from "../src/admin";
import { Identity } from "../src/auth";
/** Invoked by the isolated SQL suite after the one-time bootstrap test. */
export async function verifyDomainSql(db: Database, identity: Identity) {
  const service = new AdminService(db);
  const admin = await db.user.findUniqueOrThrow({
    where: { tenantId_objectId: identity },
  });
  const a = await service.createPlant(identity, {
    code: "A",
    name: "Plant A",
    timeZone: "Europe/Prague",
  });
  const b = await service.createPlant(identity, {
    code: "B",
    name: "Plant B",
    timeZone: "Europe/Prague",
  });
  const location = await service.createLocation(identity, {
    plantId: a.id,
    code: "HALL",
    name: "Hall",
  });
  const manager = await service.createUser(identity, {
    objectId: randomUUID(),
    displayName: "Manager A",
    roleCode: "MANAGER",
    plantIds: [a.id],
  });
  const managerIdentity = {
    tenantId: identity.tenantId,
    objectId: manager.objectId,
  };
  const operator = await service.createUser(identity, {
    objectId: randomUUID(),
    displayName: "Operator AB",
    roleCode: "OPERATOR",
    plantIds: [a.id, b.id],
  });
  const edit = {
    displayName: "Changed",
    roleCode: "TECHNICIAN",
    active: true,
    expectedVersion: 1,
  };
  await assert.rejects(service.updateUser(managerIdentity, operator.id, edit));
  await assert.rejects(service.updateUser(managerIdentity, manager.id, edit));
  await assert.rejects(
    service.createPlant(managerIdentity, {
      code: "NO",
      name: "No",
      timeZone: "UTC",
    }),
  );
  const visible = await service.users(managerIdentity, 1);
  assert.equal(
    visible.items
      .find((u) => u.id === operator.id)
      ?.memberships.some((m) => m.plantId === b.id),
    false,
  );
  await service.membership(managerIdentity, operator.id, a.id, {
    active: false,
    expectedVersion: 1,
  });
  assert.equal(
    (
      await db.userPlant.findUniqueOrThrow({
        where: { userId_plantId: { userId: operator.id, plantId: b.id } },
      })
    ).active,
    true,
  );
  await assert.rejects(
    service.membership(identity, operator.id, a.id, {
      active: true,
      expectedVersion: 1,
    }),
  );
  await assert.rejects(
    service.updateUser(identity, admin.id, { ...edit, roleCode: "OPERATOR" }),
  );
  const device = await db.device.create({
    data: { plantId: a.id, locationId: location.id, code: "D", name: "Device" },
  });
  await assert.rejects(
    db.device.create({
      data: {
        plantId: b.id,
        locationId: location.id,
        code: "WRONG",
        name: "Wrong plant",
      },
    }),
  );
  const group = await db.taskGroup.create({
    data: { plantId: a.id, code: "G", name: "Group" },
  });
  const day = new Date("2026-11-18T00:00:00Z");
  const assignment = await db.taskGroupAssignment.create({
    data: {
      plantId: a.id,
      taskGroupId: group.id,
      performerId: admin.id,
      createdBy: admin.id,
      validFromDate: day,
    },
  });
  await assert.rejects(
    db.taskGroupAssignment.create({
      data: {
        plantId: a.id,
        taskGroupId: group.id,
        performerId: admin.id,
        createdBy: admin.id,
        validFromDate: day,
        validToDate: day,
      },
    }),
  );
  const task = await db.task.create({
    data: { plantId: a.id, taskGroupId: group.id, deviceId: device.id },
  });
  const taskVersion = await db.taskVersion.create({
    data: {
      taskId: task.id,
      revision: 1,
      effectiveFromDate: day,
      name: "Check",
      instructions: "Inspect",
      required: true,
      valueKind: "HOURS",
      scheduleKind: "ONCE",
      anchorDate: day,
    },
  });
  await assert.rejects(
    db.taskVersion.update({
      where: { id: taskVersion.id },
      data: { name: "Rewrite" },
    }),
  );
  const executionData = {
    plantId: a.id,
    taskGroupId: group.id,
    businessDate: day,
    assignmentId: assignment.id,
    performerId: admin.id,
    groupName: "Group",
  };
  const starts = await Promise.allSettled([
    db.dailyGroupExecution.create({ data: executionData }),
    db.dailyGroupExecution.create({ data: executionData }),
  ]);
  assert.equal(starts.filter((r) => r.status === "fulfilled").length, 1);
  const execution = await db.dailyGroupExecution.findUniqueOrThrow({
    where: {
      taskGroupId_businessDate: { taskGroupId: group.id, businessDate: day },
    },
  });
  const occurrence = await db.taskOccurrence.create({
    data: {
      executionId: execution.id,
      plantId: a.id,
      taskGroupId: group.id,
      businessDate: day,
      taskId: task.id,
      taskVersionId: taskVersion.id,
      deviceId: device.id,
      required: true,
      deviceName: "Original name",
    },
  });
  const result = await db.inspectionResult.create({
    data: {
      occurrenceId: occurrence.id,
      deviceId: device.id,
      outcome: "INFO",
      comment: "Machine stopped",
    },
  });
  await assert.rejects(
    db.inspectionResult.update({
      where: { id: result.id },
      data: { comment: " \t\n " },
    }),
  );
  await assert.rejects(
    db.inspectionResult.update({
      where: { id: result.id },
      data: { numericValue: 0 },
    }),
  );
  const reading = await db.deviceReading.create({
    data: {
      deviceId: device.id,
      valueHours: "0.0",
      observedAt: new Date(),
      recordedBy: admin.id,
      operationId: randomUUID(),
      requestHash: "a".repeat(64),
    },
  });
  await assert.rejects(
    db.deviceReading.update({
      where: { id: reading.id },
      data: { valueHours: "1.0" },
    }),
  );
  await db.inspectionResult.update({
    where: { id: result.id },
    data: {
      outcome: "OK",
      comment: null,
      readingId: reading.id,
      retainedReadingId: reading.id,
    },
  });
  await assert.rejects(
    db.inspectionResult.update({
      where: { id: result.id },
      data: { numericValue: 0 },
    }),
  );
  const correction = {
    deviceId: device.id,
    valueHours: "1.0",
    observedAt: reading.observedAt,
    recordedBy: admin.id,
    requestHash: "b".repeat(64),
    replacesReadingId: reading.id,
    reason: "Correction",
  };
  const corrections = await Promise.allSettled([
    db.deviceReading.create({
      data: { ...correction, operationId: randomUUID() },
    }),
    db.deviceReading.create({
      data: { ...correction, operationId: randomUUID() },
    }),
  ]);
  assert.equal(corrections.filter((r) => r.status === "fulfilled").length, 1);
  await db.dailyGroupExecution.update({
    where: { id: execution.id },
    data: { state: "READY", readyAt: new Date(), version: { increment: 1 } },
  });
  await assert.rejects(
    db.inspectionResult.update({
      where: { id: result.id },
      data: { comment: "Too late" },
    }),
  );
  const inspection = await db.inspection.create({
    data: {
      plantId: a.id,
      performerId: admin.id,
      businessDate: day,
      submissionKey: randomUUID(),
      requestHash: "c".repeat(64),
    },
  });
  await db.dailyGroupExecution.update({
    where: { id: execution.id },
    data: {
      state: "SUBMITTED",
      inspectionId: inspection.id,
      version: { increment: 1 },
    },
  });
  await assert.rejects(
    db.dailyGroupExecution.delete({ where: { id: execution.id } }),
  );
  await assert.rejects(db.inspection.delete({ where: { id: inspection.id } }));
  assert.equal(
    (await db.inspectionResult.findUniqueOrThrow({ where: { id: result.id } }))
      .readingId,
    reading.id,
  );
  const beforeAudits = await db.auditEvent.count();
  await assert.rejects(
    service.updatePlant(identity, a.id, {
      code: a.code,
      name: "Changed",
      timeZone: "UTC",
      active: true,
      expectedVersion: a.version,
    }),
  );
  assert.equal(
    await db.auditEvent.count(),
    beforeAudits,
    "Failed mutation must not write audit",
  );
  // Two admins concurrently deactivate themselves; global lock must leave one alive.
  const otherAdmin = await service.createUser(identity, {
    objectId: randomUUID(),
    displayName: "Admin 2",
    roleCode: "ADMIN",
    plantIds: [],
  });
  const otherIdentity = {
    tenantId: identity.tenantId,
    objectId: otherAdmin.objectId,
  };
  const attempts = await Promise.allSettled([
    service.updateUser(identity, admin.id, {
      displayName: "Admin 1",
      roleCode: "ADMIN",
      active: false,
      expectedVersion: admin.version,
    }),
    service.updateUser(otherIdentity, otherAdmin.id, {
      displayName: "Admin 2",
      roleCode: "ADMIN",
      active: false,
      expectedVersion: otherAdmin.version,
    }),
  ]);
  assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(
    await db.user.count({ where: { roleCode: "ADMIN", active: true } }),
    1,
  );
}
