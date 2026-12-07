import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Database } from "../src/database";
import { Identity } from "../src/auth";
import { AdminService } from "../src/admin";
import { CatalogService } from "../src/catalog";
import { ReadingsService } from "../src/readings/readings";
export async function verifyReadingsSql(db: Database, identity: Identity) {
  let now = new Date();
  const advance = () => {
    now = new Date(now.getTime() + 1000);
  };
  const management = new AdminService(db);
  const catalog = new CatalogService(db);
  const service = new ReadingsService(db, { now: () => now });
  const p = await management.createPlant(identity, {
    code: "I108",
    name: "Readings",
    timeZone: "UTC",
  });
  const other = await management.createPlant(identity, {
    code: "I108OTHER",
    name: "Other",
    timeZone: "UTC",
  });
  const d = await catalog.createDevice(identity, {
    plantId: p.id,
    locationId: null,
    code: "D",
    name: "Device",
  });
  const foreign = await catalog.createDevice(identity, {
    plantId: other.id,
    locationId: null,
    code: "D",
    name: "Foreign",
  });
  const user = await management.createUser(identity, {
    objectId: randomUUID(),
    displayName: "Operator",
    roleCode: "OPERATOR",
    plantIds: [p.id],
  });
  const op = { tenantId: identity.tenantId, objectId: user.objectId };
  await assert.rejects(
    service.create(op, foreign.id, {
      operationId: randomUUID(),
      valueHours: "1",
    }),
  );
  const request = { operationId: randomUUID(), valueHours: "0" };
  const zero = await service.create(op, d.id, request);
  assert.equal(zero.valueHours, "0.0");
  assert.equal(
    (await service.create(op, d.id, { ...request, valueHours: "0.0" })).id,
    zero.id,
  );
  await assert.rejects(
    service.create(op, d.id, { ...request, valueHours: "1" }),
  );
  advance();
  const second = await service.create(op, d.id, {
    operationId: randomUUID(),
    valueHours: "100",
  });
  advance();
  await assert.rejects(
    service.create(op, d.id, { operationId: randomUUID(), valueHours: "50" }),
  );
  await assert.rejects(
    service.correct(op, second.id, {
      operationId: randomUUID(),
      valueHours: "101",
      reason: "Fix",
    }),
  );
  const correction = {
    operationId: randomUUID(),
    valueHours: "101",
    reason: "Typo",
  };
  const fixed = await service.correct(identity, second.id, correction);
  assert.equal(fixed.observedAt, second.observedAt);
  assert.equal(
    (await service.correct(identity, second.id, correction)).id,
    fixed.id,
  );
  assert.equal(
    (
      await db.deviceReading.findUniqueOrThrow({ where: { id: second.id } })
    ).valueHours.toFixed(1),
    "100.0",
  );
  await assert.rejects(
    db.deviceReading.update({
      where: { id: second.id },
      data: { valueHours: "200" },
    }),
  );
  advance();
  const races = await Promise.allSettled([
    service.correct(identity, fixed.id, {
      operationId: randomUUID(),
      valueHours: "102",
      reason: "A",
    }),
    service.correct(identity, fixed.id, {
      operationId: randomUUID(),
      valueHours: "103",
      reason: "B",
    }),
  ]);
  assert.equal(races.filter((r) => r.status === "fulfilled").length, 1);
  advance();
  const third = await service.create(op, d.id, {
    operationId: randomUUID(),
    valueHours: "200",
  });
  const list = await service.list(identity, d.id, 1);
  const effectiveSecond = list.items.find(
    (x) => x.original.id === second.id,
  )!.effective;
  await assert.rejects(
    service.correct(identity, effectiveSecond.id, {
      operationId: randomUUID(),
      valueHours: "201",
      reason: "Would break successor",
    }),
  );
  advance();
  const reset = await service.create(identity, d.id, {
    operationId: randomUUID(),
    valueHours: "5",
    allowDecrease: true,
    reason: "Meter replaced",
  });
  assert.equal(reset.decreaseAllowed, true);
  const original = await db.deviceReading.findUniqueOrThrow({
    where: { id: third.id },
  });
  const audits = await db.auditEvent.count();
  advance();
  await assert.rejects(
    db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM dbo.Bootstrap WITH (UPDLOCK,HOLDLOCK) WHERE id=1`;
      await service.appendInTransaction(
        tx,
        { id: user.id, roleCode: "OPERATOR", plantIds: [p.id] },
        d.id,
        { operationId: randomUUID(), valueHours: "6" },
      );
      throw new Error("Abort outer workflow");
    }),
  );
  assert.equal(await db.auditEvent.count(), audits);
  assert.equal(
    (await service.list(identity, d.id, 1)).items[0]?.effective.id,
    reset.id,
  );
  assert.equal(original.valueHours.toFixed(1), "200.0");
}
