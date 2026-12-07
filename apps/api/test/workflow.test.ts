import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Database } from "../src/database";
import { ExecutionWorkflow } from "../src/executions/workflow";
import { ExecutionsService } from "../src/executions/executions";
import { ReadingsService } from "../src/readings/readings";
import { InspectionsService } from "../src/inspections/inspections";
import { LoadedExecution } from "../src/executions/planning";
import {
  assertComplete,
  numericValue,
  submissionHash,
} from "../src/executions/result-values";
import { resultInput } from "../src/executions/contracts";
import { submissionInput } from "../src/inspections/contracts";
import { businessDate } from "../src/assignment-range";
const pid = randomUUID(),
  eid = randomUUID(),
  oid = randomUUID(),
  actorId = randomUUID(),
  did = randomUUID();
const identity = { tenantId: randomUUID(), objectId: randomUUID() };
function fixture() {
  let now = new Date("2026-11-18T20:00:00Z"),
    fail = false,
    active = true,
    clockCalls = 0,
    closeAt = Infinity;
  let row = {
    id: eid,
    plantId: pid,
    taskGroupId: randomUUID(),
    businessDate: new Date("2026-11-18T00:00:00Z"),
    performerId: actorId,
    assignmentId: randomUUID(),
    groupName: "Frozen group",
    state: "DRAFT",
    version: 1,
    qrRequired: false, startedAt: now,
    readyAt: null,
    inspectionId: null,
    taskOccurrences: [
      {
        id: oid,
        executionId: eid,
        plantId: pid,
        taskGroupId: "g",
        businessDate: new Date("2026-11-18T00:00:00Z"),
        taskId: randomUUID(),
        taskVersionId: randomUUID(),
        deviceId: did,
        required: true,
        deviceName: "Frozen device",
        taskVersion: {
          id: randomUUID(),
          taskId: randomUUID(),
          revision: 1,
          effectiveFromDate: new Date("2026-11-18T00:00:00Z"),
          enabled: true,
          name: "Frozen task",
          instructions: "Frozen instructions",
          required: true,
          valueKind: "NONE",
          unit: null,
          scale: null,
          scheduleKind: "ONCE",
          intervalUnit: null,
          intervalCount: null,
          anchorDate: new Date("2026-11-18T00:00:00Z"),
        },
        inspectionResult: null,
        scheduleDeferrals: [],
      },
    ],
  } as LoadedExecution;
  let reports: Prisma.InspectionGetPayload<object>[] = [];
  let audits = 0;
  const receipts=new Map<string,Record<string,unknown>>();
  let verified=false;
  const tx = {
    syncReceipt:{findUnique:async({where}:{where:{id:string}})=>receipts.get(where.id)??null,create:async({data}:{data:{id:string}})=>{receipts.set(data.id,data);return data;}},
    deviceVerification:{findUnique:async()=>verified?{id:"verified"}:null},
    $queryRaw: async () => [],
    user: {
      findUnique: async () => ({
        id: actorId,
        active,
        roleCode: "ADMIN",
        userPlants: [],
        displayName: "Actor",
      }),
      findUniqueOrThrow: async () => ({ displayName: "Actor" }),
    },
    plant: {
      findUnique: async () => ({
        id: pid,
        name: "BPS",
        active: true,
        timeZone: "Europe/Prague",
      }),
    },
    dailyGroupExecution: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        where.id === row.id ? structuredClone(row) : null,
      findUniqueOrThrow: async () => structuredClone(row),
      update: async ({
        where,
        data,
      }: {
        where: { version: number };
        data: { state?: string; readyAt?: Date | null; inspectionId?: string };
      }) => {
        assert.equal(where.version, row.version);
        row = { ...row, ...data, version: row.version + 1 };
        return structuredClone(row);
      },
    },
    inspectionResult: {
      upsert: async ({
        create,
        update,
      }: {
        create: Record<string, unknown>;
        update: Record<string, unknown>;
      }) => {
        row.taskOccurrences[0]!.inspectionResult = {
          ...(row.taskOccurrences[0]!.inspectionResult ? update : create),
          deviceReading: null,
        } as never;
      },
    },
    inspection: {
      findUnique: async ({
        where,
      }: {
        where: { performerId_submissionKey: { submissionKey: string } };
      }) =>
        reports.find(
          (r) =>
            r.submissionKey.toLowerCase() ===
            where.performerId_submissionKey.submissionKey.toLowerCase(),
        ) ?? null,
      create: async ({
        data,
      }: {
        data: Prisma.InspectionGetPayload<object>;
      }) => {
        const r = { ...data, id: randomUUID() };
        reports.push(r);
        return r;
      },
    },
    auditEvent: {
      create: async () => {
        if (fail) throw new Error("Injected audit failure");
        audits++;
      },
    },
  };
  let queue: Promise<unknown> = Promise.resolve();
  const db = {
    ...tx,
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
      const result = queue.then(async () => {
        const before = structuredClone({ row, reports, audits });
        try {
          return await fn(tx);
        } catch (e) {
          row = before.row;
          reports = before.reports;
          audits = before.audits;
          throw e;
        }
      });
      queue = result.catch(() => {});
      return result;
    },
  } as unknown as Database;
  const clock = {
    now: () =>
      ++clockCalls >= closeAt ? new Date("2026-11-18T23:00:00Z") : now,
  };
  const executions = new ExecutionsService(db, clock);
  const readings = new ReadingsService(db, clock);
  return {
    workflow: new ExecutionWorkflow(db, clock, readings, executions),
    inspections: new InspectionsService(db, clock, executions),
    row: () => row,
    requireQr:()=>{row.qrRequired=true;},
    verify:()=>{verified=true;},
    reports: () => reports,
    audits: () => audits,
    setNow: (d: string) => {
      now = new Date(d);
    },
    closeAtCall: (n: number) => {
      clockCalls = 0;
      closeAt = n;
    },
    setFail: (v: boolean) => {
      fail = v;
    },
    setActive: (v: boolean) => {
      active = v;
    },
  };
}
const result = (outcome = "OK", comment: string | null = null) => ({
  expectedVersion: 1,
  items: [{ occurrenceId: oid, outcome, comment, numericValue: null }],
});
test("result DTO enforces comments, exact numbers and rejects duplicate IDs or client times", () => {
  for (const outcome of ["MINOR", "MAJOR", "INFO"]) {
    assert.equal(
      resultInput.safeParse(result(outcome, " \n\t ")).success,
      false,
    );
    assert.equal(
      resultInput.safeParse(result(outcome, "Stopped")).success,
      true,
    );
  }
  assert.equal(
    resultInput.safeParse({ ...result(), observedAt: new Date().toISOString() })
      .success,
    false,
  );
  assert.equal(
    resultInput.safeParse({
      expectedVersion: 1,
      items: [
        result().items[0],
        { ...result().items[0], occurrenceId: oid.toUpperCase() },
      ],
    }).success,
    false,
  );
  assert.equal(numericValue("-12.50", 2), "-12.5");
  assert.equal(numericValue("0", 0), "0");
  for (const value of ["1e3", "1.234", "1000000000000", "NaN"]) {
    assert.throws(() => numericValue(value, 2));
  }
  assert.equal(
    submissionInput.safeParse({
      businessDate: "2026-11-18",
      executions: [
        { id: eid, expectedVersion: 1 },
        { id: eid.toUpperCase(), expectedVersion: 1 },
      ],
    }).success,
    false,
  );
});
test("INFO completes required documentation, optional empty tasks do not block, reopen is same-day only", async () => {
  const f = fixture();
  const saved = await f.workflow.save(
    identity,
    eid,
    result("INFO", "Machine stopped"),
  );
  assert.equal(saved.summary.documented, 1);
  assert.equal(saved.summary.physicallyPerformed, 0);
  assertComplete([
    ...saved.items,
    { ...saved.items[0]!, required: false, result: null },
  ]);
  const ready = await f.workflow.transition(identity, eid, {
    expectedVersion: 2,
  });
  assert.equal(ready.state, "READY");
  await assert.rejects(
    f.workflow.save(identity, eid, { ...result(), expectedVersion: 3 }),
  );
  const reopened = await f.workflow.transition(
    identity,
    eid,
    { expectedVersion: 3 },
    true,
  );
  assert.equal(reopened.state, "DRAFT");
  assert.equal(reopened.items[0]?.result?.comment, "Machine stopped");
  await f.workflow.transition(identity, eid, { expectedVersion: 4 });
  f.setNow("2026-11-18T23:00:00Z");
  await assert.rejects(
    f.workflow.transition(identity, eid, { expectedVersion: 5 }, true),
  );
  const late = await f.inspections.submit(identity, pid, randomUUID(), {
    businessDate: "2026-11-18",
    executions: [{ id: eid, expectedVersion: 5 }],
  });
  assert.ok(late.id);
  await assert.rejects(
    f.workflow.save(identity, eid, { ...result(), expectedVersion: 6 }),
  );
});
test("optimistic concurrency preserves one writer and audit failure rolls back the entire operation", async () => {
  const f = fixture();
  await assert.rejects(
    f.workflow.transition(identity, eid, { expectedVersion: 1 }),
  );
  const writes = await Promise.allSettled([
    f.workflow.save(identity, eid, result()),
    f.workflow.save(identity, eid, result("INFO", "Stopped")),
  ]);
  assert.equal(writes.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(f.row().version, 2);
  f.setFail(true);
  await assert.rejects(
    f.workflow.transition(identity, eid, { expectedVersion: 2 }),
  );
  assert.equal(f.row().state, "DRAFT");
  assert.equal(f.row().version, 2);
  assert.equal(f.audits(), 1);
});
test("canonical submission replays same key, rejects different payload/key and rechecks disabled account", async () => {
  const f = fixture();
  await f.workflow.save(identity, eid, result());
  await f.workflow.transition(identity, eid, { expectedVersion: 2 });
  const key = randomUUID(),
    input = {
      businessDate: "2026-11-18",
      executions: [{ id: eid, expectedVersion: 3 }],
    };
  f.setFail(true);
  await assert.rejects(f.inspections.submit(identity, pid, key, input));
  assert.equal(f.reports().length, 0);
  assert.equal(f.row().state, "READY");
  f.setFail(false);
  const replies = await Promise.all([
    f.inspections.submit(identity, pid, key, input),
    f.inspections.submit(identity, pid, key.toUpperCase(), {
      ...input,
      executions: [{ id: eid.toUpperCase(), expectedVersion: 3 }],
    }),
  ]);
  assert.equal(replies[0]?.id, replies[1]?.id);
  assert.equal(f.reports().length, 1);
  await assert.rejects(
    f.inspections.submit(identity, pid, key, {
      ...input,
      businessDate: "2026-11-19",
    }),
  );
  await assert.rejects(
    f.inspections.submit(identity, pid, randomUUID(), input),
  );
  f.setActive(false);
  await assert.rejects(f.inspections.submit(identity, pid, key, input));
  assert.equal(
    submissionHash(pid, "2026-11-18", input.executions),
    submissionHash(pid.toUpperCase(), "2026-11-18", [
      { id: eid.toUpperCase(), expectedVersion: 3 },
    ]),
  );
});
test("local midnight closes DRAFT and blocks privileged users editing somebody else's execution", async () => {
  const f = fixture();
  f.setNow("2026-11-18T22:59:59Z");
  assert.equal(
    businessDate(new Date("2026-11-18T22:59:59Z"), "Europe/Prague"),
    "2026-11-18",
  );
  f.row().performerId = randomUUID();
  await assert.rejects(f.workflow.save(identity, eid, result()));
  f.row().performerId = actorId;
  f.setNow("2026-11-18T23:00:00Z");
  await assert.rejects(f.workflow.save(identity, eid, result()));
  assert.equal(f.row().version, 1);
});

test("midnight reached during saving rolls back results; complete checks its exact READY timestamp", async () => {
  const f = fixture();
  f.closeAtCall(3);
  await assert.rejects(f.workflow.save(identity, eid, result()));
  assert.equal(f.row().version, 1);
  assert.equal(f.row().taskOccurrences[0]!.inspectionResult, null);
  f.closeAtCall(Infinity);
  await f.workflow.save(identity, eid, result());
  f.closeAtCall(3);
  await assert.rejects(
    f.workflow.transition(identity, eid, { expectedVersion: 2 }),
  );
  assert.equal(f.row().state, "DRAFT");
  assert.equal(f.row().version, 2);
  assert.equal(
    businessDate(new Date("2026-07-01T21:59:59Z"), "Europe/Prague"),
    "2026-07-01",
  );
  assert.equal(
    businessDate(new Date("2026-07-01T22:00:00Z"), "Europe/Prague"),
    "2026-07-02",
  );
});

test("clearing is audited, reopens required documentation and cannot affect READY", async () => {
  const f = fixture();
  await f.workflow.save(identity, eid, result("INFO", "Stopped"));
  const cleared = await f.workflow.save(identity, eid, {
    expectedVersion: 2,
    items: [
      { occurrenceId: oid, outcome: null, comment: null, numericValue: null },
    ],
  });
  assert.equal(cleared.summary.remainingRequired, 1);
  assert.equal(cleared.items[0]!.result!.outcome, null);
  assert.equal(f.audits(), 2);
  await assert.rejects(
    f.workflow.transition(identity, eid, { expectedVersion: cleared.version }),
  );
  await f.workflow.save(identity, eid, { ...result(), expectedVersion: 3 });
  await f.workflow.transition(identity, eid, { expectedVersion: 4 });
  await assert.rejects(
    f.workflow.save(identity, eid, {
      expectedVersion: 5,
      items: [
        { occurrenceId: oid, outcome: null, comment: null, numericValue: null },
      ],
    }),
  );
});

test("I2 requires a verified device and replays an acknowledged operation without duplicate writes",async()=>{
 const f=fixture();f.requireQr();const operationId=randomUUID(),body={...result(),operationId,capturedAt:"2026-11-18T20:00:00Z"};
 await assert.rejects(f.workflow.save(identity,eid,body));assert.equal(f.row().version,1);
 f.verify();await f.workflow.save(identity,eid,body);assert.equal(f.row().version,2);const audits=f.audits();
 await f.workflow.save(identity,eid,body);assert.equal(f.row().version,2);assert.equal(f.audits(),audits);
 await assert.rejects(f.workflow.save(identity,eid,{...body,items:[{...body.items[0],comment:"Changed"}]}));
 f.setActive(false);await assert.rejects(f.workflow.save(identity,eid,body));
});
test("I2 rejects future and previous-day offline observation timestamps",async()=>{
 const f=fixture();
 for(const capturedAt of ["2026-11-19T20:00:00Z","2026-11-17T20:00:00Z","2026-11-18T20:05:00Z"]){await assert.rejects(f.workflow.save(identity,eid,{...result(),operationId:randomUUID(),capturedAt}));assert.equal(f.row().version,1);}
});

for (const valueKind of ["NUMBER", "HOURS"]) {
 test(`INFO on ${valueKind} needs a comment, accepts no measurement and remains nonphysical`,async()=>{
  const f=fixture(); const version=f.row().taskOccurrences[0]!.taskVersion;
  version.valueKind=valueKind;version.unit=valueKind==="HOURS"?"h":"bar";version.scale=1;
  await assert.rejects(async()=>f.workflow.save(identity,eid,result("INFO",null)));
  const saved=await f.workflow.save(identity,eid,result("INFO","Zařízení odstaveno"));
  assert.equal(saved.summary.remainingRequired,0);assert.equal(saved.summary.physicallyPerformed,0);assert.equal(saved.summary.info,1);
  assert.equal(saved.items[0]!.result!.numericValue,null);assert.equal(saved.items[0]!.result!.readingId,null);
  const completed=await f.workflow.transition(identity,eid,{expectedVersion:saved.version});
  assert.equal(completed.state,"READY");
 });
}
