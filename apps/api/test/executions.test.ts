import { Prisma } from "@prisma/client";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assertStartAssignment,
  ensureSameDay,
  summarize,
  PlanItem,
  LoadedExecution,
} from "../src/executions/planning";
import { startInput } from "../src/executions/contracts";
import { ExecutionsService } from "../src/executions/executions";
import { Database } from "../src/database";
const gid = "029b1be6-b81b-4bea-9123-a3f3fda9c851",
  pid = "566fb5a7-150b-40c3-a83a-cf9a4cc62846";
const definition = {
  id: "v1",
  taskId: "t1",
  revision: 1,
  effectiveFromDate: "2026-11-18",
  enabled: true,
  name: "Check",
  instructions: "Inspect",
  required: true,
  valueKind: "NONE",
  unit: null,
  scale: null,
  scheduleKind: "RECURRING",
  intervalUnit: "DAY",
  intervalCount: 1,
  anchorDate: "2026-11-18",
};
const item: PlanItem = {
  occurrenceId: "o1",
  taskId: "t1",
  deviceId: "d1",
  deviceName: "Device",
  required: true,
  definition,
  result: null,
};
test("assignment gate rejects gaps, overlaps and other performers without an administrative override", () => {
  assert.throws(() => assertStartAssignment([], "admin"));
  assert.throws(() =>
    assertStartAssignment(
      [
        { id: "a", performerId: "operator" },
        { id: "b", performerId: "admin" },
      ],
      "admin",
    ),
  );
  assert.throws(() =>
    assertStartAssignment([{ id: "a", performerId: "operator" }], "admin"),
  );
  assert.equal(
    assertStartAssignment([{ id: "a", performerId: "operator" }], "operator")
      .id,
    "a",
  );
  assert.equal(startInput.safeParse({ performerId: "admin" }).success, false);
  assert.equal(
    startInput.safeParse({ businessDate: "2026-11-17" }).success,
    false,
  );
});
test("remaining required and INFO documentation stay separate from physical performance", () => {
  const info = {
    ...item,
    result: {
      outcome: "INFO",
      comment: "Machine stopped",
      numericValue: null,
      readingId: null,
      observedAt: null,
    },
  };
  const optional = { ...item, required: false };
  const ok = {
    ...item,
    result: {
      outcome: "OK",
      comment: null,
      numericValue: null,
      readingId: null,
      observedAt: null,
    },
  };
  const summary = summarize([info, optional, ok]);
  assert.equal(summary.remainingRequired, 0);
  assert.equal(summary.documented, 2);
  assert.equal(summary.physicallyPerformed, 1);
  assert.equal(summary.info, 1);
  assert.equal(
    summarize([{ ...info, result: { ...info.result, comment: "  " } }])
      .remainingRequired,
    1,
  );
  assert.equal(
    summarize([
      {
        ...item,
        definition: { ...definition, valueKind: "HOURS" },
        result: { ...ok.result, numericValue: "0" },
      },
    ]).remainingRequired,
    1,
  );
  assert.equal(
    summarize([
      {
        ...item,
        definition: { ...definition, valueKind: "NUMBER" },
        result: { ...ok.result, numericValue: "0" },
      },
    ]).remainingRequired,
    0,
  );
});
test("a day closing at the server decision is rejected", () => {
  assert.throws(() => ensureSameDay("2026-11-18", "2026-11-19"));
  assert.doesNotThrow(() => ensureSameDay("2026-11-18", "2026-11-18"));
});
function fixture() {
  let now = new Date("2026-11-18T12:00:00Z");
  let owner = "actor";
  let creates = 0;
  let audits = 0;
  let clockCalls = 0;
  let closeDuringStart = false;
  let failOccurrences = false;
  const rowVersion = {
    ...definition,
    effectiveFromDate: new Date("2026-11-18T00:00:00Z"),
    anchorDate: new Date("2026-11-18T00:00:00Z"),
  };
  const rows = new Map<string, LoadedExecution>();
  const db = {
    user: {
      findUnique: async () => ({
        id: "actor",
        roleCode: "ADMIN",
        active: true,
        userPlants: [],
      }),
    },
    plant: {
      findUnique: async () => ({ id: pid, active: true, timeZone: "UTC" }),
    },
    taskGroup: {
      findUnique: async () => ({
        id: gid,
        plantId: pid,
        active: true,
        name: "Original group",
      }),
    },
    taskGroupAssignment: {
      findMany: async () => [{ id: "assignment", performerId: owner }],
    },
    task: {
      findMany: async () => [
        {
          id: "t1",
          deviceId: "d1",
          device: { name: "Original device" },
          taskVersions: [rowVersion],
          scheduleExceptions: [],
        },
      ],
    },
    dailyGroupExecution: {
      findUnique: async (q: {
        where: { taskGroupId_businessDate: { businessDate: Date } };
      }) =>
        rows.get(q.where.taskGroupId_businessDate.businessDate.toISOString()) ??
        null,
      create: async (q: {
        data: Prisma.DailyGroupExecutionCreateManyInput;
      }) => {
        assert.equal(
          "taskOccurrences" in q.data,
          false,
          "Nested parent FK input must never be sent to Prisma",
        );
        creates++;
        const row: LoadedExecution = {
          id: `e${creates}`,
          plantId: pid,
          taskGroupId: gid,
          performerId: "actor",
          assignmentId: "assignment",
          businessDate: new Date(q.data.businessDate),
          state: "DRAFT",
          version: 1,
          qrRequired: false, startedAt: new Date(q.data.startedAt!),
          readyAt: null,
          inspectionId: null,
          groupName: "Original group",
          taskOccurrences: [],
        };
        rows.set(row.businessDate.toISOString(), row);
        return row;
      },
      findUniqueOrThrow: async (q: { where: { id: string } }) => {
        const row = [...rows.values()].find((r) => r.id === q.where.id);
        assert.ok(row);
        return row;
      },
    },
    taskOccurrence: {
      createMany: async (q: {
        data: Prisma.TaskOccurrenceCreateManyInput[];
      }) => {
        for (const [i, o] of q.data.entries()) {
          const row = [...rows.values()].find((r) => r.id === o.executionId);
          assert.ok(row);
          assert.equal(o.plantId, row.plantId);
          assert.equal(o.taskGroupId, row.taskGroupId);
          assert.equal(
            new Date(o.businessDate).getTime(),
            row.businessDate.getTime(),
          );
          row.taskOccurrences.push({
            ...o,
            id: `o${i}`,
            businessDate: new Date(o.businessDate),
            taskVersion: structuredClone(rowVersion),
            inspectionResult: null,
            scheduleDeferrals: [],
          });
          if (failOccurrences)
            throw new Error("Simulated occurrence insert failure");
        }
        return { count: q.data.length };
      },
    },
    auditEvent: {
      create: async () => {
        audits++;
      },
    },
    $queryRaw: async () => [{ id: gid }],
    $transaction: async (fn: (tx: unknown) => unknown) => {
      // Explicit transactional test double; SQL atomicity remains an integration test.
      const before = structuredClone(rows);
      const previousCreates = creates;
      const previousAudits = audits;
      try {
        return await fn(db);
      } catch (e) {
        rows.clear();
        for (const [k, v] of before) rows.set(k, v);
        creates = previousCreates;
        audits = previousAudits;
        throw e;
      }
    },
  };
  const clock = {
    now: () => {
      clockCalls++;
      return closeDuringStart && clockCalls > 1
        ? new Date("2026-11-19T00:00:00Z")
        : now;
    },
  };
  const service = new ExecutionsService(db as unknown as Database, clock);
  return {
    service,
    rows,
    setOwner: (v: string) => {
      owner = v;
    },
    nextDay: () => {
      now = new Date("2026-11-19T12:00:00Z");
    },
    crossMidnight: () => {
      closeDuringStart = true;
    },
    failOccurrences: (value: boolean) => {
      failOccurrences = value;
    },
    counts: () => ({ creates, audits }),
  };
}
const identity = { tenantId: pid, objectId: gid };
test("start service reuses own execution, freezes occurrences and creates a new day separately (test DB fixture)", async () => {
  const f = fixture();
  const first = await f.service.start(identity, gid, {});
  const again = await f.service.start(identity, gid, {});
  assert.equal(first.id, again.id);
  assert.deepEqual(f.counts(), { creates: 1, audits: 1 });
  assert.equal(first.items[0]?.definition.name, "Check");
  assert.equal(first.items[0]?.deviceName, "Original device");
  f.nextDay();
  const second = await f.service.start(identity, gid, {});
  assert.notEqual(second.id, first.id);
  assert.equal(second.businessDate, "2026-11-19");
  assert.equal(f.rows.size, 2);
});
test("start rejects foreign assignment or midnight before any write (test DB fixture)", async () => {
  const other = fixture();
  other.setOwner("operator");
  await assert.rejects(other.service.start(identity, gid, {}));
  assert.deepEqual(other.counts(), { creates: 0, audits: 0 });
  const midnight = fixture();
  midnight.crossMidnight();
  await assert.rejects(midnight.service.start(identity, gid, {}));
  assert.deepEqual(midnight.counts(), { creates: 0, audits: 0 });
});

test("failure inserting occurrences leaves no execution or audit and a retry can start (transactional fixture)", async () => {
  const f = fixture();
  f.failOccurrences(true);
  await assert.rejects(
    f.service.start(identity, gid, {}),
    /Simulated occurrence/,
  );
  assert.equal(f.rows.size, 0);
  assert.deepEqual(f.counts(), { creates: 0, audits: 0 });
  f.failOccurrences(false);
  const started = await f.service.start(identity, gid, {});
  assert.equal(started.items.length, 1);
  assert.deepEqual(f.counts(), { creates: 1, audits: 1 });
});
