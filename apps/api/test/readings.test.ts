import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Prisma, DeviceReading } from "@prisma/client";
import {
  canonicalHours,
  hoursTenths,
  readingHash,
  readingChain,
  validateNeighbours,
  requireCorrectionRole,
} from "../src/readings/values";
import { readingInput, correctionInput } from "../src/readings/contracts";
import { ReadingsService } from "../src/readings/readings";
import { Database } from "../src/database";
test("hours preserve decimal(12,1) precision without floats and reject rounding or negative input", () => {
  for (const [raw, expected] of [
    ["0", "0.0"],
    ["0.1", "0.1"],
    ["99999999999.9", "99999999999.9"],
  ])
    assert.equal(canonicalHours(raw!), expected);
  assert.equal(hoursTenths("99999999999.9"), 999999999999n);
  for (const valueHours of [
    "-1",
    "1.23",
    "1e3",
    "NaN",
    "100000000000",
    "01.0",
    1,
  ])
    assert.equal(
      readingInput.safeParse({ operationId: randomUUID(), valueHours }).success,
      false,
    );
  assert.equal(
    readingInput.safeParse({
      operationId: randomUUID(),
      valueHours: "1",
      allowDecrease: true,
    }).success,
    false,
  );
  assert.equal(
    correctionInput.safeParse({
      operationId: randomUUID(),
      valueHours: "1",
      reason: "  ",
    }).success,
    false,
  );
});
test("operation hash is canonical and binds correction target, reason and exception", () => {
  assert.equal(
    readingHash("READING", "d", "1", false, null),
    readingHash("READING", "d", "1.0", false, null),
  );
  assert.notEqual(
    readingHash("CORRECTION", "a", "1", false, "fix"),
    readingHash("CORRECTION", "b", "1", false, "fix"),
  );
});
test("linear corrections and chronological neighbours reject branches and invalid later decreases", () => {
  const root: { id: string; replacesReadingId: string | null } = {
    id: "a",
    replacesReadingId: null,
  };
  const rows = [
    { id: "b", replacesReadingId: "a" },
    { id: "c", replacesReadingId: "b" },
  ];
  assert.equal(readingChain(root, rows).at(-1)?.id, "c");
  assert.throws(() =>
    readingChain(root, [...rows, { id: "d", replacesReadingId: "a" }]),
  );
  assert.throws(() =>
    validateNeighbours("90", { valueHours: "100" }, undefined, false),
  );
  assert.doesNotThrow(() =>
    validateNeighbours("90", { valueHours: "100" }, undefined, true),
  );
  assert.throws(() =>
    validateNeighbours(
      "400",
      undefined,
      { valueHours: "300", decreaseAllowed: false },
      true,
    ),
  );
  assert.doesNotThrow(() =>
    validateNeighbours(
      "400",
      undefined,
      { valueHours: "300", decreaseAllowed: true },
      false,
    ),
  );
  for (const roleCode of ["OPERATOR", "MANAGER", "TECHNICIAN"])
    assert.throws(() =>
      requireCorrectionRole({ id: "u", plantIds: [], roleCode }),
    );
});
function fixture() {
  const deviceId = randomUUID(),
    plantId = randomUUID(),
    userId = randomUUID();
  let now = new Date("2026-11-18T12:00:00Z");
  let roleCode = "OPERATOR";
  let active = true;
  const rows: DeviceReading[] = [];
  let audits = 0;
  const db = {
    user: {
      findUnique: async () => ({
        id: userId,
        roleCode,
        active,
        userPlants: [{ plantId }],
      }),
    },
    plant: { findUnique: async () => ({ id: plantId, active: true }) },
    device: {
      findUnique: async () => ({ id: deviceId, plantId, active: true }),
    },
    deviceReading: {
      findUnique: async (q: {
        where: {
          recordedBy_operationId?: { recordedBy: string; operationId: string };
          id?: string;
        };
      }) =>
        rows.find((r) =>
          q.where.id
            ? r.id === q.where.id
            : r.recordedBy === q.where.recordedBy_operationId?.recordedBy &&
              r.operationId === q.where.recordedBy_operationId?.operationId,
        ) ?? null,
      findMany: async () =>
        rows
          .slice()
          .sort((a, b) => a.observedAt.getTime() - b.observedAt.getTime()),
      create: async (q: { data: Prisma.DeviceReadingUncheckedCreateInput }) => {
        const r = {
          ...q.data,
          id: randomUUID(),
          source: "MANUAL",
          replacesReadingId: q.data.replacesReadingId ?? null,
          reason: q.data.reason ?? null,
          decreaseAllowed: q.data.decreaseAllowed ?? false,
          valueHours: new Prisma.Decimal(String(q.data.valueHours)),
          observedAt: new Date(q.data.observedAt),
          recordedAt: new Date(q.data.recordedAt!),
        } as DeviceReading;
        rows.push(r);
        return r;
      },
    },
    auditEvent: {
      create: async () => {
        audits++;
      },
    },
    $queryRaw: async () => [],
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(db),
  };
  return {
    service: new ReadingsService(db as unknown as Database, { now: () => now }),
    identity: { tenantId: randomUUID(), objectId: randomUUID() },
    deviceId,
    rows,
    counts: () => audits,
    advance: () => {
      now = new Date(now.getTime() + 1000);
    },
    role: (v: string) => {
      roleCode = v;
    },
    deactivate: () => {
      active = false;
    },
  };
}
test("reading service retries return the same row, changed payload conflicts and current access is checked", async () => {
  const f = fixture();
  const dto = { operationId: randomUUID(), valueHours: "0" };
  const first = await f.service.create(f.identity, f.deviceId, dto);
  assert.equal(
    (
      await f.service.create(f.identity, f.deviceId, {
        ...dto,
        valueHours: "0.0",
      })
    ).id,
    first.id,
  );
  assert.equal(
    (await f.service.create(f.identity, f.deviceId.toUpperCase(), dto)).id,
    first.id,
  );
  assert.equal(f.rows.length, 1);
  assert.equal(f.counts(), 1);
  await assert.rejects(
    f.service.create(f.identity, f.deviceId, { ...dto, valueHours: "1" }),
  );
  f.deactivate();
  await assert.rejects(f.service.create(f.identity, f.deviceId, dto));
});
test("service corrections are append-only, role gated, preserve observation time and retry before leaf conflict", async () => {
  const f = fixture();
  const original = await f.service.create(f.identity, f.deviceId, {
    operationId: randomUUID(),
    valueHours: "10",
  });
  f.advance();
  const correction = {
    operationId: randomUUID(),
    valueHours: "11",
    reason: "Typo",
  };
  await assert.rejects(f.service.correct(f.identity, original.id, correction));
  f.role("SUPERVISOR");
  const fixed = await f.service.correct(f.identity, original.id, correction);
  assert.equal(fixed.observedAt, original.observedAt);
  assert.notEqual(fixed.recordedAt, original.recordedAt);
  assert.equal(fixed.replacesReadingId, original.id);
  assert.equal(
    (await f.service.correct(f.identity, original.id, correction)).id,
    fixed.id,
  );
  assert.equal(f.rows[0]?.valueHours.toFixed(1), "10.0");
  await assert.rejects(
    f.service.correct(f.identity, original.id, {
      ...correction,
      operationId: randomUUID(),
    }),
  );
});
test("normal decreases fail; an authorized reasoned exception is explicit, not a computed reset", async () => {
  const f = fixture();
  await f.service.create(f.identity, f.deviceId, {
    operationId: randomUUID(),
    valueHours: "100",
  });
  f.advance();
  const dto = { operationId: randomUUID(), valueHours: "5" };
  await assert.rejects(f.service.create(f.identity, f.deviceId, dto));
  await assert.rejects(
    f.service.create(f.identity, f.deviceId, {
      ...dto,
      allowDecrease: true,
      reason: "Replacement",
    }),
  );
  f.role("ADMIN");
  assert.equal(
    (
      await f.service.create(f.identity, f.deviceId, {
        ...dto,
        allowDecrease: true,
        reason: "Replacement",
      })
    ).decreaseAllowed,
    true,
  );
});
