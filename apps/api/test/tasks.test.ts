import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  isDue,
  previewDates,
  dateValue,
  versionOn,
} from "../src/tasks/calendar";
import {
  definitionInput,
  publishInput,
  taskInput,
  previewInput,
} from "../src/tasks/contracts";
import { ensureFuture, ensurePublicationOrder } from "../src/tasks/tasks";
const definition = {
  effectiveFromDate: "2026-01-01",
  enabled: true,
  name: "Check",
  instructions: "Inspect",
  required: true,
  valueKind: "NONE" as const,
  unit: null,
  scale: null,
  scheduleKind: "RECURRING" as const,
  intervalUnit: "MONTH" as const,
  intervalCount: 1,
  anchorDate: "2026-01-31",
};
const calendar = (d = definition) => ({
  ...d,
  effectiveFromDate: dateValue(d.effectiveFromDate),
  anchorDate: dateValue(d.anchorDate),
});
test("monthly and yearly schedules clamp from original anchor without drift", () => {
  assert.deepEqual(previewDates(calendar(), "2026-01-01", "2026-04-30"), [
    "2026-01-31",
    "2026-02-28",
    "2026-03-31",
    "2026-04-30",
  ]);
  const leap = {
    ...calendar(),
    anchorDate: dateValue("2024-02-29"),
    effectiveFromDate: dateValue("2024-01-01"),
    intervalUnit: "YEAR",
  };
  for (const day of ["2024-02-29", "2025-02-28", "2028-02-29"])
    assert.equal(isDue(leap, dateValue(day)), true);
  assert.equal(isDue(leap, dateValue("2028-02-28")), false);
  assert.deepEqual(
    previewDates(
      { ...calendar(), intervalCount: 2 },
      "2026-01-01",
      "2026-06-30",
    ),
    ["2026-01-31", "2026-03-31", "2026-05-31"],
  );
});
test("ONCE, day and week intervals respect effective date and inclusive calendar dates", () => {
  assert.deepEqual(
    previewDates(
      {
        ...calendar(),
        scheduleKind: "ONCE",
        intervalUnit: null,
        intervalCount: null,
      },
      "2026-01-01",
      "2026-04-30",
    ),
    ["2026-01-31"],
  );
  const daily = {
    ...calendar(),
    anchorDate: dateValue("2026-02-01"),
    intervalUnit: "DAY",
    intervalCount: 2,
  };
  assert.deepEqual(previewDates(daily, "2026-02-01", "2026-02-07"), [
    "2026-02-01",
    "2026-02-03",
    "2026-02-05",
    "2026-02-07",
  ]);
  assert.equal(
    isDue({ ...daily, intervalUnit: "WEEK" }, dateValue("2026-02-15")),
    true,
  );
  assert.equal(
    isDue(
      { ...daily, effectiveFromDate: dateValue("2026-03-01") },
      dateValue("2026-02-01"),
    ),
    false,
  );
  assert.equal(
    isDue({ ...daily, enabled: false }, dateValue("2026-02-01")),
    false,
  );
});
test("latest effective definition wins, including disabling versions, independent of revision order", () => {
  const first = { ...calendar(), revision: 1 };
  const disabled = {
    ...calendar(),
    revision: 2,
    effectiveFromDate: dateValue("2026-02-01"),
    enabled: false,
  };
  assert.equal(
    versionOn([disabled, first], dateValue("2026-01-31"))?.revision,
    1,
  );
  assert.equal(
    versionOn([first, disabled], dateValue("2026-02-01"))?.enabled,
    false,
  );
  assert.equal(versionOn([first], dateValue("2025-12-31")), undefined);
});
test("strict definitions reject meter schedules, malformed dates, irrelevant measurement fields and oversized previews", () => {
  assert.equal(definitionInput.safeParse(definition).success, true);
  for (const update of [
    { scheduleKind: "METER" },
    { intervalUnit: "HOURS" },
    { intervalCount: 0 },
    { anchorDate: "2026-02-30" },
    { valueKind: "NONE", scale: 1 },
    { valueKind: "HOURS", unit: null, scale: null },
  ])
    assert.equal(
      definitionInput.safeParse({ ...definition, ...update }).success,
      false,
    );
  assert.equal(
    definitionInput.safeParse({
      ...definition,
      valueKind: "HOURS",
      unit: "h",
      scale: 1,
    }).success,
    true,
  );
  assert.equal(
    publishInput.safeParse({
      ...definition,
      expectedLatestRevision: 1,
      revision: 9,
    }).success,
    false,
  );
  assert.equal(
    taskInput.safeParse({
      plantId: randomUUID(),
      taskGroupId: randomUUID(),
      deviceId: randomUUID(),
      definition,
    }).success,
    true,
  );
  assert.equal(
    previewInput.safeParse({
      plantId: randomUUID(),
      definition,
      fromDate: "2026-01-01",
      toDate: "2030-01-01",
    }).success,
    false,
  );
  assert.throws(() => ensureFuture("2026-11-18", "2026-11-18"));
  assert.throws(() => ensureFuture("2026-11-17", "2026-11-18"));
  assert.doesNotThrow(() => ensureFuture("2026-11-19", "2026-11-18"));
});

test("preview stops at the maximum ISO calendar date without overflowing string iteration", () => {
  const v = {
    ...calendar(),
    scheduleKind: "ONCE",
    anchorDate: dateValue("9999-12-31"),
  };
  assert.deepEqual(previewDates(v, "9999-12-31", "9999-12-31"), ["9999-12-31"]);
});

test("publications cannot precede an existing future revision and ONCE must still have a reachable date", () => {
  assert.throws(() => ensurePublicationOrder("2026-11-20", "2026-12-01"));
  assert.throws(() => ensurePublicationOrder("2026-12-01", "2026-12-01"));
  assert.doesNotThrow(() => ensurePublicationOrder("2026-12-02", "2026-12-01"));
  assert.equal(
    definitionInput.safeParse({
      ...definition,
      scheduleKind: "ONCE",
      intervalUnit: null,
      intervalCount: null,
      effectiveFromDate: "2026-02-01",
      anchorDate: "2026-01-31",
    }).success,
    false,
  );
});

test("one-off planning adds a future task tomorrow, postpones today and preserves the regular anchor", async () => {
  const { dueWithExceptions, assertDeferrable } = await import("../src/tasks/schedule-exceptions");
  const monthly={...calendar(),anchorDate:dateValue("2026-11-21"),intervalUnit:"MONTH"};
  const tomorrow={requestedDate:dateValue("2026-11-23"),targetDate:dateValue("2026-11-24"),postponed:false};
  assert.equal(isDue(monthly,tomorrow.targetDate),false);
  assert.equal(dueWithExceptions(monthly,tomorrow.targetDate,[tomorrow]),true);
  assert.equal(dueWithExceptions(monthly,dateValue("2026-12-21"),[tomorrow]),true);
  assert.equal(dueWithExceptions(monthly,dateValue("2026-12-24"),[tomorrow]),false);
  const daily={...monthly,intervalUnit:"DAY"};
  const moved={...tomorrow,postponed:true};
  assert.equal(dueWithExceptions(daily,moved.requestedDate,[moved]),false);
  assert.equal(dueWithExceptions(daily,moved.targetDate,[moved]),true);
  const movedAgain={requestedDate:moved.targetDate,targetDate:dateValue("2026-11-25"),postponed:true};
  assert.equal(dueWithExceptions(daily,moved.targetDate,[moved,movedAgain]),false);
  assert.equal(dueWithExceptions({...daily,enabled:false},moved.targetDate,[moved]),false);
  assert.doesNotThrow(()=>assertDeferrable({state:"DRAFT",hasResult:false}));
  for(const state of ["READY","SUBMITTED"]) assert.throws(()=>assertDeferrable({state,hasResult:false}));
  assert.throws(()=>assertDeferrable({state:"DRAFT",hasResult:true}));
});

test("catalog filters use current names and scoped last results, with Czech and QR search", async () => {
  const {matchesTaskFilters,taskListFilters}=await import("../src/tasks/list-filters");
  const task={currentVersion:{name:"Příjmová hala",required:true},latestVersion:{name:"Future",required:false},deviceName:"Čerpadlo",deviceQrCode:"VYS00001",lastResult:{businessDate:"2026-11-20"}};
  for(const search of ["prijmova","ČERPADLO","vys00001"]) assert.equal(matchesTaskFilters(task,{search},"2026-11-23"),true);
  assert.equal(matchesTaskFilters(task,{search:"Future"},"2026-11-23"),false);
  assert.equal(matchesTaskFilters(task,{required:"required",lastCheck:"week"},"2026-11-23"),true);
  assert.equal(matchesTaskFilters(task,{required:"optional"},"2026-11-23"),false);
  assert.equal(matchesTaskFilters(task,{lastCheck:"today"},"2026-11-23"),false);
  assert.equal(matchesTaskFilters({...task,lastResult:null},{lastCheck:"never"},"2026-11-23"),true);
  assert.equal(taskListFilters.safeParse({pageSize:101}).success,false);
  assert.equal(taskListFilters.safeParse({deviceId:"foreign-invalid"}).success,false);
});

test("tomorrow service authorizes, replays once and rejects completed or stale requests without writes", async () => {
  const {TasksService}=await import("../src/tasks/tasks");
  const id=randomUUID(), plantId=randomUUID(), groupId=randomUUID(), actorId=randomUUID();
  let role="ADMIN", source: null|{id:string;executionId:string;inspectionResult:unknown;dailyGroupExecution:{state:string}}=null;
  let stored: null|{id:string;taskId:string;requestedDate:Date;targetDate:Date;postponed:boolean}=null;
  let audits=0, versions=0;
  const tx={
    $queryRaw:async()=>[],
    user:{findUnique:async()=>({id:actorId,roleCode:role,active:true,userPlants:[{plantId,active:true}]})},
    plant:{findUnique:async()=>({id:plantId,active:true,timeZone:"Europe/Prague"})},
    task:{findUnique:async()=>({id,plantId,taskGroupId:groupId,device:{active:true},taskGroup:{active:true},taskVersions:[{...calendar(),anchorDate:dateValue("2026-12-23"),effectiveFromDate:dateValue("2026-11-01")} ]})},
    taskOccurrence:{findUnique:async()=>source},
    taskScheduleException:{findUnique:async()=>stored,findMany:async()=>[],create:async({data}:{data:Omit<NonNullable<typeof stored>,"id">})=>(stored={id:randomUUID(),...data})},
    dailyGroupExecution:{update:async()=>{versions++;}},
    auditEvent:{create:async()=>{audits++;}},
  };
  const db={...tx,$transaction:async(callback:(q:typeof tx)=>Promise<unknown>)=>callback(tx)};
  const service=new TasksService(db as unknown as import("../src/database").Database,{now:()=>new Date("2026-11-23T12:00:00Z")});
  const identity={tenantId:randomUUID(),objectId:randomUUID()};
  await assert.rejects(service.scheduleTomorrow(identity,id,{expectedDate:"2026-11-22"}));
  role="OPERATOR";await assert.rejects(service.scheduleTomorrow(identity,id,{expectedDate:"2026-11-23"}));
  assert.equal(audits,0); role="ADMIN";
  const added=await service.scheduleTomorrow(identity,id,{expectedDate:"2026-11-23"});
  assert.equal(added.date,"2026-11-24");assert.equal(added.postponed,false);
  assert.deepEqual(await service.scheduleTomorrow(identity,id,{expectedDate:"2026-11-23"}),added);
  assert.equal(audits,1);stored=null;
  source={id:randomUUID(),executionId:randomUUID(),inspectionResult:null,dailyGroupExecution:{state:"READY"}};
  await assert.rejects(service.scheduleTomorrow(identity,id,{expectedDate:"2026-11-23"}));
  source.dailyGroupExecution.state="DRAFT";source.inspectionResult={outcome:"OK"};
  await assert.rejects(service.scheduleTomorrow(identity,id,{expectedDate:"2026-11-23"}));
  assert.equal(audits,1);source.inspectionResult=null;
  const moved=await service.scheduleTomorrow(identity,id,{expectedDate:"2026-11-23"});
  assert.equal(moved.postponed,true);assert.equal(versions,1);assert.equal(audits,2);
});
