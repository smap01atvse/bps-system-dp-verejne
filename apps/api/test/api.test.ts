import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Controller, Get } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { AdminService } from "../src/admin";
import { AppModule } from "../src/app";
import { Database } from "../src/database";
import { configureHttp } from "../src/http";
@Controller("private-test")
class PrivateTestController {
  @Get() get() {
    return { secret: "must never leave server" };
  }
}
test("HTTP health, readiness failure, headers and fail-closed policy", async () => {
  let healthy = true;
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [PrivateTestController],
  })
    .overrideProvider(Database)
    .useValue({
      $queryRaw: async () => {
        if (!healthy) throw new Error("private database details");
        return [{ ok: 1 }];
      },
    })
    .compile();
  const app = module.createNestApplication({ logger: false });
  configureHttp(app);
  try {
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    const live = await fetch(`${base}/api/health/live`);
    assert.equal(live.status, 200);
    assert.equal(live.headers.get("x-content-type-options"), "nosniff");
    assert.equal((await fetch(`${base}/api/health/ready`)).status, 200);
    healthy = false;
    const ready = await fetch(`${base}/api/health/ready`);
    assert.equal(ready.status, 503);
    assert.equal((await ready.text()).includes("private database"), false);
    const denied = await fetch(`${base}/api/private-test`, {
      headers: { authorization: "Bearer arbitrary" },
    });
    assert.equal(denied.status, 401);
    assert.equal((await denied.text()).includes("must never"), false);
  } finally {
    await app.close();
  }
});

test("HTTP rejects unknown and disabled identities, denies operator administration and validates DTOs", async () => {
  const { TokenVerifier } = await import("../src/auth");
  const identity = {
    tenantId: "51e902d4-fc51-4d5f-ad77-8d3d16bac4b0",
    objectId: "428048c8-2b69-43a9-9fa0-d1dc21494002",
  };
  let account: {
    id: string;
    active: boolean;
    roleCode: string;
    userPlants: never[];
  } | null = null;
  const fakeDb = {
    user: { findUnique: async () => account },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(fakeDb),
    $queryRaw: async () => [{ id: 1 }],
  };
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Database)
    .useValue(fakeDb)
    .overrideProvider(TokenVerifier)
    .useValue({ verify: async () => identity })
    .compile();
  const app = module.createNestApplication({ logger: false });
  configureHttp(app);
  try {
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    const headers = {
      authorization: "Bearer test-only-DI",
      "Content-Type": "application/json",
    };
    assert.equal((await fetch(`${base}/api/me`, { headers })).status, 403);
    account = {
      id: identity.objectId,
      active: false,
      roleCode: "OPERATOR",
      userPlants: [],
    };
    assert.equal((await fetch(`${base}/api/me`, { headers })).status, 403);
    account.active = true;
    assert.equal((await fetch(`${base}/api/users`, { headers })).status, 403);
    assert.equal(
      (
        await fetch(`${base}/api/plants`, {
          method: "POST",
          headers,
          body: JSON.stringify({ code: "X", name: "X", timeZone: "UTC" }),
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(`${base}/api/devices`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            plantId: identity.objectId,
            locationId: null,
            code: "D",
            name: "Device",
          }),
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(
          `${base}/api/task-groups/${identity.objectId}/assignment-range`,
          {
            method: "PUT",
            headers,
            body: JSON.stringify({
              performerId: identity.objectId,
              fromDate: "2026-11-20",
              toDate: null,
              reason: "Change",
              expectedGroupVersion: 1,
            }),
          },
        )
      ).status,
      403,
    );
    const definition = {
      effectiveFromDate: "2026-11-20",
      enabled: true,
      name: "Check",
      instructions: "",
      required: true,
      valueKind: "NONE",
      unit: null,
      scale: null,
      scheduleKind: "ONCE",
      intervalUnit: null,
      intervalCount: null,
      anchorDate: "2026-11-20",
    };
    assert.equal(
      (
        await fetch(`${base}/api/tasks`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            plantId: identity.objectId,
            taskGroupId: identity.objectId,
            deviceId: identity.objectId,
            definition,
          }),
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(
          `${base}/api/task-groups/${identity.objectId}/executions/start`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({ performerId: identity.objectId }),
          },
        )
      ).status,
      400,
    );
    assert.equal(
      (await fetch(`${base}/api/plants/${identity.objectId}/plan`, { headers }))
        .status,
      404,
    );
    assert.equal(
      (
        await fetch(`${base}/api/devices/${identity.objectId}/readings`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            operationId: identity.objectId,
            valueHours: 1.23,
          }),
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(`${base}/api/readings/${identity.objectId}/corrections`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            operationId: identity.objectId,
            valueHours: "1",
            reason: "Fix",
          }),
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(`${base}/api/executions/${identity.objectId}/results`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            expectedVersion: 1,
            items: [
              {
                occurrenceId: identity.objectId,
                outcome: "INFO",
                comment: " ",
                numericValue: null,
              },
            ],
          }),
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(`${base}/api/executions/${identity.objectId}/complete`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            expectedVersion: 1,
            performerId: identity.objectId,
          }),
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(`${base}/api/plants/${identity.objectId}/inspections`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            businessDate: "2026-11-18",
            executions: [{ id: identity.objectId, expectedVersion: 1 }],
          }),
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(`${base}/api/inspections?plantId=${identity.objectId}`, {
          headers,
        })
      ).status,
      404,
    );
    assert.equal(
      (
        await fetch(
          `${base}/api/inspections?plantId=${identity.objectId}&fromDate=2026-11-20&toDate=2026-11-18`,
          { headers },
        )
      ).status,
      400,
    );
    account.roleCode = "ADMIN";
    assert.equal(
      (
        await fetch(
          `${base}/api/task-groups/${identity.objectId}/assignment-range`,
          {
            method: "PUT",
            headers,
            body: JSON.stringify({
              performerId: identity.objectId,
              fromDate: "2026-02-30",
              toDate: null,
              reason: "Change",
              expectedGroupVersion: 1,
            }),
          },
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(`${base}/api/plants`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            code: "X",
            name: "X",
            timeZone: "UTC",
            roleCode: "ADMIN",
          }),
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(`${base}/api/plants`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            code: "X",
            name: "X",
            timeZone: "Invalid/Zone",
          }),
        })
      ).status,
      400,
    );
  } finally {
    await app.close();
  }
});

test("HTTP workflow routes carry verified identity, versions and idempotency header; disabled accounts are denied before dispatch", async () => {
  const { TokenVerifier } = await import("../src/auth");
  const { ExecutionWorkflow } = await import("../src/executions/workflow");
  const { InspectionsService } = await import("../src/inspections/inspections");
  const identity = {
    tenantId: "51e902d4-fc51-4d5f-ad77-8d3d16bac4b0",
    objectId: "428048c8-2b69-43a9-9fa0-d1dc21494002",
  };
  let active = true;
  const seen: unknown[][] = [];
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Database)
    .useValue({ user: { findUnique: async () => ({ active }) } })
    .overrideProvider(TokenVerifier)
    .useValue({ verify: async () => identity })
    .overrideProvider(ExecutionWorkflow)
    .useValue({
      save: async (...args: unknown[]) => {
        seen.push(args);
        return { version: 2 };
      },
      transition: async (...args: unknown[]) => {
        seen.push(args);
        return { version: 3 };
      },
    })
    .overrideProvider(InspectionsService)
    .useValue({
      submit: async (...args: unknown[]) => {
        seen.push(args);
        return { id: identity.objectId };
      },
      list: async (...args: unknown[]) => {
        seen.push(args);
        return { page: 1, total: 0, items: [] };
      },
      detail: async (...args: unknown[]) => {
        seen.push(args);
        return { id: identity.objectId };
      },
    })
    .compile();
  const app = module.createNestApplication({ logger: false });
  configureHttp(app);
  try {
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    const headers = {
      authorization: "Bearer DI-test-only",
      "Content-Type": "application/json",
      "Idempotency-Key": identity.objectId,
    };
    const save = {
      expectedVersion: 1,
      items: [
        {
          occurrenceId: identity.objectId,
          outcome: "INFO",
          comment: "Stopped",
          numericValue: null,
        },
      ],
    };
    assert.equal(
      (
        await fetch(`${base}/api/executions/${identity.objectId}/results`, {
          method: "PATCH",
          headers,
          body: JSON.stringify(save),
        })
      ).status,
      200,
    );
    assert.deepEqual(seen[0], [identity, identity.objectId, save]);
    for (const endpoint of ["complete", "reopen"])
      assert.equal(
        (
          await fetch(
            `${base}/api/executions/${identity.objectId}/${endpoint}`,
            {
              method: "POST",
              headers,
              body: JSON.stringify({ expectedVersion: 2 }),
            },
          )
        ).status,
        201,
      );
    assert.equal(seen[2]![3], true);
    const body = {
      businessDate: "2026-11-18",
      executions: [{ id: identity.objectId, expectedVersion: 3 }],
    };
    assert.equal(
      (
        await fetch(`${base}/api/plants/${identity.objectId}/inspections`, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        })
      ).status,
      201,
    );
    assert.deepEqual(seen[3], [
      identity,
      identity.objectId,
      identity.objectId,
      body,
    ]);
    assert.equal(
      (
        await fetch(`${base}/api/inspections?plantId=${identity.objectId}`, {
          headers,
        })
      ).status,
      200,
    );
    assert.equal(
      (await fetch(`${base}/api/inspections/${identity.objectId}`, { headers }))
        .status,
      200,
    );
    active = false;
    assert.equal(
      (
        await fetch(`${base}/api/plants/${identity.objectId}/inspections`, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        })
      ).status,
      403,
    );
    assert.equal(seen.length, 6);
  } finally {
    await app.close();
  }
});

test("own profile exposes the authenticated application's display name", async () => {
  const tx = {
    user: {
      findUnique: async () => ({id:"u",active:true,roleCode:"OPERATOR",userPlants:[{plantId:"p"}]}),
      findUniqueOrThrow: async (query: unknown) => {
        assert.deepEqual(query,{where:{id:"u"},select:{displayName:true}});
        return {displayName:"Testovací operátor"};
      },
    },
    plant: {findMany:async()=>[]},
  };
  const db = {$transaction: async (fn: (tx: unknown)=>Promise<unknown>) => fn(tx)} as unknown as Database;
  const result=await new AdminService(db).me({tenantId:"tenant",objectId:"object"});
  assert.equal(result.displayName,"Testovací operátor");assert.equal(result.id,"u");
  assert.equal(result.roleCode,"OPERATOR");
});
