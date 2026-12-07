import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Test } from "@nestjs/testing";
import { Controller, Get } from "@nestjs/common";
import { AppModule } from "../src/app";
import { Database } from "../src/database";
import { configureHttp, prismaValidationDetails } from "../src/http";
import { Prisma } from "@prisma/client";
import { apiContracts } from "../src/contracts";
import { TokenVerifier } from "../src/auth";
test("Prisma validation diagnostics retain known schema names without query values or secrets", () => {
  const error = new Prisma.PrismaClientValidationError(
    'Invalid `tx.device.update()` invocation: data: { qrChangeReason: "private-label" }; Unknown argument `qrChangeReason`. password=secret',
    { clientVersion: "6.19.3" },
  );
  assert.deepEqual(prismaValidationDetails(error), { validationKind: "UNKNOWN_ARGUMENT", validationArgument: "qrChangeReason", validationOperation: "device.update" });
  const secret = new Prisma.PrismaClientValidationError('Unknown argument `privateSecretValue`.', { clientVersion: "6.19.3" });
  assert.deepEqual(prismaValidationDetails(secret), { validationKind: "UNKNOWN_ARGUMENT" });
  const missing = new Prisma.PrismaClientValidationError('Invalid `tx.auditEvent.create()` invocation: Argument `data` is missing.', { clientVersion: "6.19.3" });
  assert.deepEqual(prismaValidationDetails(missing), { validationKind: "MISSING_ARGUMENT", validationArgument: "data", validationOperation: "auditEvent.create" });
  assert.deepEqual(prismaValidationDetails(new Error('password=secret')), {});
});
@Controller("test-error")
class ErrorController {
  @Get() get() {
    throw new Error("password=private-SQL-secret Bearer private-token");
  }
}
test("every declared business endpoint is fail-closed; body/content limits and error/log redaction apply", async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [ErrorController],
  })
    .overrideProvider(Database)
    .useValue({ user: { findUnique: async () => ({ active: true }) } })
    .overrideProvider(TokenVerifier)
    .useValue({
      verify: async () => ({ tenantId: randomUUID(), objectId: randomUUID() }),
    })
    .compile();
  const app = module.createNestApplication({
    logger: false,
    bodyParser: false,
  });
  const logs: unknown[] = [];
  configureHttp(app, (e) => logs.push(e));
  try {
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    for (const c of apiContracts) {
      const path = c.path.replace(/\{[^}]+\}/g, randomUUID());
      const response = await fetch(base + "/api" + path, {
        method: c.method.toUpperCase(),
        headers: { "Content-Type": "application/json" },
        ...("body" in c ? { body: "{}" } : {}),
      });
      assert.equal(response.status, 401, c.operationId);
      assert.equal(response.headers.get("cache-control"), "no-store");
    }
    const auth = {
      authorization: "Bearer test-DI",
      "Content-Type": "application/json",
    };
    assert.equal(
      (
        await fetch(base + "/api/users", {
          method: "POST",
          headers: auth,
          body: JSON.stringify({ data: "x".repeat(530000) }),
        })
      ).status,
      413,
    );
    assert.equal(
      (
        await fetch(base + "/api/users", {
          method: "POST",
          headers: auth,
          body: "{invalid",
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(base + "/api/users", {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: "x",
        })
      ).status,
      415,
    );
    const error = await fetch(
      base + "/api/test-error?token=must-not-be-logged",
      { headers: auth },
    );
    assert.equal(error.status, 500);
    assert.match(error.headers.get("x-request-id") ?? "", /^[0-9a-f-]{36}$/);
    assert.doesNotMatch(await error.text(), /private|password|Bearer|SELECT/);
    assert.doesNotMatch(
      JSON.stringify(logs),
      /private|password|Bearer|must-not-be-logged/,
    );
  } finally {
    await app.close();
  }
});

test("audit scope rejects operators, foreign BPS and non-admin global queries", async () => {
  const { AuditService } = await import("../src/audit/audit");
  const plantId = randomUUID();
  let role = "OPERATOR";
  let plants: string[] = [plantId];
  const calls: unknown[] = [];
  const fake = {
    user: {
      findUnique: async () => ({
        id: randomUUID(),
        active: true,
        roleCode: role,
        userPlants: plants.map((plantId) => ({ plantId })),
      }),
    },
    plant: { findUnique: async () => ({ id: plantId, active: true }) },
    auditEvent: {
      count: async (q: unknown) => {
        calls.push(q);
        return 0;
      },
      findMany: async (q: unknown) => {
        calls.push(q);
        return [];
      },
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(fake),
  };
  const service = new AuditService(fake as unknown as Database),
    identity = { tenantId: randomUUID(), objectId: randomUUID() };
  await assert.rejects(service.list(identity, { plantId }));
  role = "SUPERVISOR";
  await assert.rejects(service.list(identity, {}));
  await service.list(identity, { plantId });
  assert.match(JSON.stringify(calls), /EXECUTION_RESULTS_CLEARED/);
  assert.doesNotMatch(JSON.stringify(calls), /USER_UPDATED/);
  plants = [];
  await assert.rejects(service.list(identity, { plantId }));
  role = "ADMIN";
  await assert.doesNotReject(service.list(identity, {}));
});

test("production runtime principal check rejects db_owner, missing migration and deployment privileges", async () => {
  const { verifyRuntimeIdentity } = await import("../src/runtime-identity");
  const valid = {
    noticeColumn: 4, exportColumn: 64, serviceColumn: 24,
    serviceInspectionColumn:16,
    runtimeRole: 1,
    ownerRole: 0,
    controlDb: 0,
    alterSchema: 0,
    migrationWrite: 0,
    retainedColumn: 16,
    qrCodeColumn: 80,
    performerEmailColumn: 508,
    fieldworkColumn: 1, syncColumn: 64,
    scheduleExceptionColumn: 16,
  };
  for (const patch of [
    { serviceColumn: null },
    { serviceInspectionColumn:null },
    { ownerRole: 1 },
    { runtimeRole: 0 },
    { controlDb: 1 },
    { alterSchema: 1 },
    { migrationWrite: 1 },
    { retainedColumn: null },
    { qrCodeColumn: null },
    { performerEmailColumn: null },
    { fieldworkColumn: null }, { syncColumn: null },
    { scheduleExceptionColumn: null },
  ])
    await assert.rejects(
      verifyRuntimeIdentity({
        $queryRaw: async () => [{ ...valid, ...patch }],
      } as unknown as Database),
    );
  await assert.doesNotReject(
    verifyRuntimeIdentity({
      $queryRaw: async () => [valid],
    } as unknown as Database),
  );
});
