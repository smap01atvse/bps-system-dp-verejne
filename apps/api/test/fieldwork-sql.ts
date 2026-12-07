import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { Database } from "../src/database";
import { Identity } from "../src/auth";
import { AdminService } from "../src/admin";
import { CatalogService } from "../src/catalog";
import { TasksService } from "../src/tasks/tasks";
import { ExecutionsService } from "../src/executions/executions";
import { ExecutionWorkflow } from "../src/executions/workflow";
import { ReadingsService } from "../src/readings/readings";
import { FieldworkService } from "../src/fieldwork/fieldwork";
import { addDays } from "../src/tasks/calendar";
import { businessDate } from "../src/assignment-range";
export async function verifyFieldworkSql(db: Database, admin: Identity) {
  let now = new Date();
  const clock = { now: () => now },
    management = new AdminService(db),
    catalog = new CatalogService(db),
    tasks = new TasksService(db, clock),
    executions = new ExecutionsService(db, clock),
    field = new FieldworkService(db, clock),
    workflow = new ExecutionWorkflow(
      db,
      clock,
      new ReadingsService(db, clock),
      executions,
    );
  const plant = await management.createPlant(admin, {
    code: "I2FIELD",
    name: "Fieldwork",
    timeZone: "Europe/Prague",
  });
  const group = await catalog.createGroup(admin, {
    plantId: plant.id,
    code: "G",
    name: "Field group",
  });
  const location = await management.createLocation(admin, {
    plantId: plant.id, code: "HALL", name: "Fieldwork hall",
  });
  const device = await catalog.createDevice(admin, {
    plantId: plant.id,
    locationId: location.id,
    code: "D",
    name: "Device",
  });
  const user = await management.createUser(admin, {
    objectId: randomUUID(),
    displayName: "Field operator",
    roleCode: "OPERATOR",
    plantIds: [plant.id],
  });
  const other = await management.createUser(admin, {
    objectId: randomUUID(),
    displayName: "Outside operator",
    roleCode: "OPERATOR",
    plantIds: [],
  });
  const actor = { tenantId: admin.tenantId, objectId: user.objectId },
    outside = { tenantId: admin.tenantId, objectId: other.objectId };
  const day = addDays(businessDate(now, plant.timeZone), 1);
  await tasks.create(admin, {
    plantId: plant.id,
    taskGroupId: group.id,
    deviceId: device.id,
    definition: {
      effectiveFromDate: day,
      enabled: true,
      name: "Field task",
      instructions: "Check",
      required: true,
      valueKind: "NONE",
      unit: null,
      scale: null,
      scheduleKind: "ONCE",
      intervalUnit: null,
      intervalCount: null,
      anchorDate: day,
    },
  });
  await catalog.replace(admin, group.id, {
    performerId: user.id,
    fromDate: day,
    toDate: null,
    reason: "Assign",
    expectedGroupVersion: 1,
  });
  now = new Date(day + "T10:00:00Z");
  const e = await executions.start(actor, group.id, {});
  assert.equal(e.qrRequired, true);
  const unverifiedPlan = await executions.plan(actor, plant.id, undefined);
  assert.equal(unverifiedPlan.groups[0]!.qrRequired, true);
  assert.deepEqual(unverifiedPlan.groups[0]!.verifiedDeviceIds, []);
  const body = {
    operationId: randomUUID(),
    capturedAt: now.toISOString(),
    expectedVersion: e.version,
    items: [
      {
        occurrenceId: e.items[0]!.occurrenceId!,
        outcome: "OK",
        comment: null,
        numericValue: null,
      },
    ],
  };
  await assert.rejects(workflow.save(actor, e.id, body));
  await assert.rejects(
    field.verifications(actor, e.id, { deviceId: device.id, code: "WRONG" }),
  );
  await assert.rejects(
    field.verifications(admin, e.id, {
      deviceId: device.id,
      code: device.qrCode,
    }),
  );
  await field.verifications(actor, e.id, {
    deviceId: device.id,
    code: device.qrCode,
  });
  await field.verifications(actor, e.id, {
    deviceId: device.id,
    code: device.qrIdentifier,
  });
  const verifiedPlan = await executions.plan(actor, plant.id, undefined);
  assert.deepEqual(verifiedPlan.groups[0]!.verifiedDeviceIds, [device.id]);
  const otherActorPlan = await executions.plan(admin, plant.id, undefined);
  assert.deepEqual(otherActorPlan.groups[0]!.verifiedDeviceIds, []);
  assert.equal(
    await db.deviceVerification.count({ where: { executionId: e.id } }),
    1,
  );
  const photo = (
    await sharp({
      create: { width: 16, height: 16, channels: 3, background: "#00ff00" },
    })
      .png()
      .toBuffer()
  ).toString("base64");
  const upload = {
    id: randomUUID(),
    title: "Control",
    mime: "image/png",
    base64: photo,
    occurrenceId: e.items[0]!.occurrenceId!,
  };
  await field.addFile(actor, device.id, upload);
  await field.addFile(actor, device.id, upload);
  assert.equal(await db.fieldAttachment.count({ where: { id: upload.id } }), 1);
  await assert.rejects(field.file(outside, upload.id));
  const stored = await field.file(actor, upload.id);
  assert.equal(stored.kind, "CONTROL");
  assert.equal(stored.mime, "image/jpeg");
  await assert.rejects(
    field.addFile(actor, device.id, {
      ...upload,
      id: randomUUID(),
      occurrenceId: undefined,
    }),
  );
  const reference = await field.addFile(admin, device.id, {
    ...upload,
    id: randomUUID(),
    occurrenceId: undefined,
    title: "Reference",
  });
  assert.equal(reference.kind, "REFERENCE");
  await field.addDocument(admin, device.id, {
    id: randomUUID(),
    title: "Manual",
    url: "https://docs.example.invalid/manual.pdf",
  });
  const resources = await field.resources(
    actor,
    device.id,
    upload.occurrenceId,
  );
  assert.equal(resources.files.length, 2);
  assert.equal(resources.documents.length, 1);
  const saved = await workflow.save(actor, e.id, body);
  const version = saved.version;
  await workflow.save(actor, e.id, body);
  assert.equal((await executions.detail(actor, e.id)).version, version);
  await assert.rejects(
    workflow.save(actor, e.id, {
      ...body,
      capturedAt: new Date(now.getTime() + 1000).toISOString(),
    }),
  );
  await assert.rejects(
    db.deviceVerification.deleteMany({ where: { executionId: e.id } }),
  );
  await assert.rejects(
    db.fieldAttachment.update({
      where: { id: upload.id },
      data: { title: "Changed" },
    }),
  );
  await assert.rejects(
    db.dailyGroupExecution.update({
      where: { id: e.id },
      data: { qrRequired: false },
    }),
  );
  await assert.rejects(
    db.syncReceipt.deleteMany({ where: { executionId: e.id } }),
  );
  // I2 operational feedback: replace the label without replacing the device.
  const change = { code: device.code, name: device.name, locationId: device.locationId,
    active: device.active, expectedVersion: device.version, qrCode: "FIELD-QR-ROTATED",
    qrChangeReason: "Replacement of the physical label" };
  await assert.rejects(catalog.updateDevice(actor, device.id, change));
  await assert.rejects(catalog.updateDevice(admin, device.id, { ...change, qrChangeReason: undefined }));
  const rotated = await catalog.updateDevice(admin, device.id, change);
  assert.equal(rotated.id, device.id);
  assert.equal(rotated.locationId, location.id);
  assert.notEqual(rotated.qrIdentifier, device.qrIdentifier);
  for (const code of [device.qrCode!, device.qrIdentifier]) {
    await assert.rejects(field.verifications(actor, e.id, { deviceId: device.id, code }));
  }
  assert.deepEqual((await field.verifications(actor, e.id)).deviceIds, [device.id]);
  await field.verifications(actor, e.id, { deviceId: device.id, code: rotated.qrCode! });
  assert.equal(await db.deviceVerification.count({ where: { executionId: e.id } }), 1);
  assert.equal(await db.auditEvent.count({ where: { action: "DEVICE_QR_CHANGED", entityId: device.id,
    reason: change.qrChangeReason } }), 1);
  await assert.rejects(catalog.updateDevice(admin, device.id, { ...change, qrCode: "STALE" }));
  await assert.rejects(catalog.createDevice(admin, { plantId: plant.id, code: "DUP", name: "Duplicate",
    locationId: null, qrCode: rotated.qrCode! }));
  assert.equal((await executions.detail(actor, e.id)).items[0]!.result!.outcome, "OK");
  await management.updateUser(admin, user.id, {
    expectedVersion: user.version,
    displayName: user.displayName,
    roleCode: "OPERATOR",
    active: false,
  });
  await assert.rejects(workflow.save(actor, e.id, body));
}
