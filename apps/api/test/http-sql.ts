import "reflect-metadata";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Test } from "@nestjs/testing";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { z } from "zod";
import { AppModule } from "../src/app";
import { Database } from "../src/database";
import { Clock } from "../src/clock";
import { configureHttp } from "../src/http";
import { Identity, TokenVerifier, verifyAccessToken } from "../src/auth";
import { apiContracts } from "../src/contracts";
import { businessDate } from "../src/assignment-range";
import { addDays } from "../src/tasks/calendar";
type Contract = (typeof apiContracts)[number];
type Out<K extends Contract["operationId"]> = z.infer<
  Extract<Contract, { operationId: K }>["response"]
>;
/** Genuine HTTP + SQL + production JWT verifier; synthetic RSA issuer, NOT company Entra. */
export async function verifyHttpSql(db: Database, identity: Identity) {
  let now = new Date();
  const day = addDays(businessDate(now, "UTC"), 1);
  const key = await generateKeyPair("RS256");
  const resolver = createLocalJWKSet({
    keys: [
      { ...(await exportJWK(key.publicKey)), kid: "http-sql", alg: "RS256" },
    ],
  });
  const config = {
    tenantId: identity.tenantId,
    audience: randomUUID(),
    clientId: randomUUID(),
    scope: "access_as_user",
  };
  const token = async (oid: string) => {
    const t = Math.floor(Date.now() / 1000);
    return new SignJWT({
      tid: config.tenantId,
      oid,
      ver: "2.0",
      azp: config.clientId,
      scp: config.scope,
    })
      .setProtectedHeader({ alg: "RS256", kid: "http-sql" })
      .setIssuer(`https://login.microsoftonline.com/${config.tenantId}/v2.0`)
      .setAudience(config.audience)
      .setIssuedAt(t)
      .setNotBefore(t - 1)
      .setExpirationTime(t + 600)
      .sign(key.privateKey);
  };
  const adminToken = await token(identity.objectId);
  // Test-only diagnostics: preserve the original failure without printing SQL,
  // arguments, connection strings or credentials.
  const databaseErrors: Record<string, string>[] = [];
  const diagnosticDb = db.$extends({ query: {
    $allOperations: async ({ model, operation, args, query }) => {
      try { return await query(args); }
      catch (error) {
        const e = error as { code?: unknown; meta?: Record<string, unknown> };
        const details: Record<string, string> = { operation, ...(model ? { model } : {}) };
        if (typeof e.code === "string" && /^P[0-9]{4}$/.test(e.code)) details.code = e.code;
        for (const key of ["field_name", "constraint", "target", "code"]) {
          const value = e.meta?.[key];
          const safe = Array.isArray(value) ? value.join(",") : value;
          if (typeof safe === "string" && /^[A-Za-z0-9_.,()[\] -]{1,200}$/.test(safe)) details[key] = safe;
        }
        databaseErrors.push(details);
        throw error;
      }
    },
  } });
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Database)
    .useValue(diagnosticDb)
    .overrideProvider(Clock)
    .useValue({ now: () => now })
    .overrideProvider(TokenVerifier)
    .useValue({
      verify: (value: string) => verifyAccessToken(value, config, resolver),
    })
    .compile();
  const app = module.createNestApplication({
    logger: false,
    bodyParser: false,
  });
  configureHttp(app, () => {});
  try {
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    async function call<T>(
      method: string,
      path: string,
      body?: unknown,
      jwt = adminToken,
      expected = 201,
      extra: Record<string, string> = {},
    ) {
      databaseErrors.length = 0;
      const response = await fetch(base + "/api" + path, {
        method,
        headers: {
          authorization: "Bearer " + jwt,
          "Content-Type": "application/json",
          ...extra,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const data = await response.json();
      assert.equal(
        response.status,
        expected,
        method + " " + path + " " + JSON.stringify(data) +
          " databaseDiagnostics=" + JSON.stringify(databaseErrors),
      );
      return data as T;
    }
    const plant = await call<Out<"createPlant">>("POST", "/plants", {
      code: "HTTP109",
      name: "HTTP SQL BPS",
      timeZone: "UTC",
    });
    const user = await call<Out<"createUser">>("POST", "/users", {
      objectId: randomUUID(),
      displayName: "HTTP operator",
      roleCode: "OPERATOR",
      plantIds: [plant.id],
    });
    const operatorToken = await token(user.objectId);
    const other = await call<Out<"createUser">>("POST", "/users", {
      objectId: randomUUID(),
      displayName: "Other HTTP operator",
      roleCode: "OPERATOR",
      plantIds: [plant.id],
    });
    const otherToken = await token(other.objectId);
    const device = await call<Out<"createDevice">>("POST", "/devices", {
      plantId: plant.id,
      code: "HTTP",
      name: "HTTP device",
      locationId: null,
    });
    const group = await call<Out<"createTaskGroup">>("POST", "/task-groups", {
      plantId: plant.id,
      code: "HTTP",
      name: "HTTP group",
    });
    const definition = {
      effectiveFromDate: day,
      enabled: true,
      name: "Inspection",
      instructions: "Inspect seals",
      required: true,
      valueKind: "NONE",
      unit: null,
      scale: null,
      scheduleKind: "RECURRING",
      intervalUnit: "DAY",
      intervalCount: 1,
      anchorDate: day,
    };
    await call("POST", "/tasks", {
      plantId: plant.id,
      taskGroupId: group.id,
      deviceId: device.id,
      definition,
    });
    await call("POST", "/tasks", {
      plantId: plant.id,
      taskGroupId: group.id,
      deviceId: device.id,
      definition: {
        ...definition,
        name: "Hours",
        valueKind: "HOURS",
        unit: "h",
        scale: 1,
      },
    });
    await call(
      "PUT",
      `/task-groups/${group.id}/assignment-range`,
      {
        performerId: user.id,
        fromDate: day,
        toDate: null,
        reason: "HTTP assignment",
        expectedGroupVersion: 1,
      },
      adminToken,
      200,
    );
    now = new Date(day + "T12:00:00Z");
    const plan = await call<Out<"getDailyPlan">>(
      "GET",
      `/plants/${plant.id}/plan`,
      undefined,
      operatorToken,
      200,
    );
    assert.equal(plan.groups[0]!.canStart, true);
    let run = await call<Out<"startGroupExecution">>(
      "POST",
      `/task-groups/${group.id}/executions/start`,
      {},
      operatorToken,
    );
    const info = run.items.find((i) => i.definition.valueKind === "NONE")!,
      hours = run.items.find((i) => i.definition.valueKind === "HOURS")!;
    const infoItem = {
      occurrenceId: info.occurrenceId!,
      outcome: "INFO",
      comment: "Unavailable",
      numericValue: null,
    };
    await call(
      "PATCH",
      `/executions/${run.id}/results`,
      { expectedVersion: run.version, items: [{ ...infoItem, comment: " " }] },
      operatorToken,
      400,
    );
    await call(
      "PATCH",
      `/executions/${run.id}/results`,
      {
        expectedVersion: run.version,
        items: [infoItem],
        performerId: other.id,
      },
      operatorToken,
      400,
    );
    await call(
      "PATCH",
      `/executions/${run.id}/results`,
      { expectedVersion: run.version, items: [infoItem] },
      otherToken,
      403,
    );
    // I2 requires QR verification on every newly started execution. Keep the
    // HTTP regression on the same public workflow as the production client.
    assert.equal(run.qrRequired, true);
    await call(
      "PATCH",
      `/executions/${run.id}/results`,
      { expectedVersion: run.version, items: [infoItem] },
      operatorToken,
      409,
    );
    const verified = await call<Out<"verifyDeviceQr">>(
      "POST",
      `/executions/${run.id}/device-verifications`,
      { deviceId: device.id, code: device.qrIdentifier },
      operatorToken,
    );
    assert.ok(verified.deviceIds.includes(device.id));
    run = await call(
      "PATCH",
      `/executions/${run.id}/results`,
      {
        expectedVersion: run.version,
        items: [
          infoItem,
          {
            occurrenceId: hours.occurrenceId!,
            outcome: "OK",
            comment: null,
            numericValue: null,
            reading: { operationId: randomUUID(), valueHours: "100.0" },
          },
        ],
      },
      operatorToken,
      200,
    );
    assert.equal(run.summary.physicallyPerformed, 1);
    assert.equal(run.summary.info, 1);
    const readingId = run.items.find((i) => i.definition.valueKind === "HOURS")!
      .result!.readingId!;
    const clear = {
      occurrenceId: hours.occurrenceId!,
      outcome: null,
      comment: null,
      numericValue: null,
    };
    run = await call(
      "PATCH",
      `/executions/${run.id}/results`,
      { expectedVersion: run.version, items: [clear] },
      operatorToken,
      200,
    );
    assert.equal(run.summary.remainingRequired, 1);
    assert.equal(
      run.items.find((i) => i.definition.valueKind === "HOURS")!.result!
        .retainedReading!.id,
      readingId,
    );
    assert.equal(
      await db.deviceReading.count({ where: { deviceId: device.id } }),
      1,
    );
    run = await call(
      "PATCH",
      `/executions/${run.id}/results`,
      {
        expectedVersion: run.version,
        items: [
          {
            occurrenceId: hours.occurrenceId!,
            outcome: "OK",
            comment: "Retain measurement",
            numericValue: null,
            readingId,
          },
        ],
      },
      operatorToken,
      200,
    );
    const restored = await call<Out<"getExecution">>(
      "GET",
      `/executions/${run.id}`,
      undefined,
      operatorToken,
      200,
    );
    assert.equal(
      restored.items.find((i) => i.definition.valueKind === "HOURS")!.result!
        .readingId,
      readingId,
    );
    const race = await Promise.all([
      fetch(base + `/api/executions/${run.id}/results`, {
        method: "PATCH",
        headers: {
          authorization: "Bearer " + operatorToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          expectedVersion: run.version,
          items: [infoItem],
        }),
      }),
      fetch(base + `/api/executions/${run.id}/results`, {
        method: "PATCH",
        headers: {
          authorization: "Bearer " + operatorToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          expectedVersion: run.version,
          items: [infoItem],
        }),
      }),
    ]);
    assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
    run = await call(
      "GET",
      `/executions/${run.id}`,
      undefined,
      operatorToken,
      200,
    );
    run = await call(
      "POST",
      `/executions/${run.id}/complete`,
      { expectedVersion: run.version },
      operatorToken,
    );
    await call(
      "PATCH",
      `/executions/${run.id}/results`,
      { expectedVersion: run.version, items: [clear] },
      operatorToken,
      409,
    );
    run = await call(
      "POST",
      `/executions/${run.id}/reopen`,
      { expectedVersion: run.version },
      operatorToken,
    );
    run = await call(
      "POST",
      `/executions/${run.id}/complete`,
      { expectedVersion: run.version },
      operatorToken,
    );
    const submissionKey = randomUUID(),
      body = {
        businessDate: day,
        executions: [{ id: run.id, expectedVersion: run.version }],
      };
    const report = await call<Out<"submitInspection">>(
      "POST",
      `/plants/${plant.id}/inspections`,
      body,
      operatorToken,
      201,
      { "Idempotency-Key": submissionKey },
    );
    const repeat = await call<Out<"submitInspection">>(
      "POST",
      `/plants/${plant.id}/inspections`,
      body,
      operatorToken,
      201,
      { "Idempotency-Key": submissionKey },
    );
    assert.equal(report.id, repeat.id);
    await call(
      "POST",
      `/plants/${plant.id}/inspections`,
      body,
      operatorToken,
      409,
      { "Idempotency-Key": randomUUID() },
    );
    now = new Date(day + "T13:00:00Z");
    await call("POST", `/readings/${readingId}/corrections`, {
      operationId: randomUUID(),
      valueHours: "101.0",
      reason: "Correction",
    });
    const detail = await call<Out<"getInspection">>(
      "GET",
      `/inspections/${report.id}`,
      undefined,
      operatorToken,
      200,
    );
    assert.equal(detail.readingCorrections[0]!.original.valueHours, "100.0");
    assert.equal(detail.readingCorrections[0]!.effective.valueHours, "101.0");
    const history = await call<Out<"listInspections">>(
      "GET",
      `/inspections?plantId=${plant.id}`,
      undefined,
      operatorToken,
      200,
    );
    assert.equal(history.total, 1);
    // Corrected I3 goes through the actual controller and SQL-backed report.
    const assessments=detail.groups.flatMap(g=>g.items).filter(i=>i.result?.outcome).map((i,index)=>({occurrenceId:i.occurrenceId!,outcome:index===0?"MINOR":i.result!.outcome!,serviceMode:index===0?"INTERNAL":"NONE",comment:"HTTP report assessment"}));
    const reviewBody={id:randomUUID(),expectedRevision:0,state:"REVIEWED",comment:"",assessments};
    await call("POST",`/inspections/${report.id}/reviews`,reviewBody,operatorToken,403);
    await call("POST",`/inspections/${report.id}/reviews`,reviewBody,adminToken,201);
    await call("POST",`/inspections/${report.id}/reviews`,reviewBody,adminToken,201);
    const cases=await call<Out<"listServiceCases">>("GET",`/service-cases?plantId=${plant.id}`,undefined,operatorToken,200);
    assert.equal(cases.length,1);
    const serviceBody={id:randomUUID(),plantId:plant.id,items:cases.map(f=>({faultId:f.id,expectedVersion:f.version,repaired:true,note:"HTTP repair"}))};
    await call("POST","/service-inspections",serviceBody,operatorToken,201);
    await call("POST","/service-inspections",serviceBody,operatorToken,201);
    const serviceHistory=await call<Out<"listServiceInspections">>("GET",`/service-inspections?plantId=${plant.id}`,undefined,adminToken,200);
    assert.equal(serviceHistory.total,1);
    assert.equal(serviceHistory.items[0]!.items[0]!.repaired,true);
    const afterReview=await call<Out<"getInspection">>("GET",`/inspections/${report.id}`,undefined,operatorToken,200);
    assert.deepEqual(afterReview.groups.flatMap(g=>g.items).map(i=>i.result),detail.groups.flatMap(g=>g.items).map(i=>i.result));

    await call("GET", `/inspections/${report.id}`, undefined, otherToken, 404);
    await call(
      "GET",
      `/audit?plantId=${plant.id}`,
      undefined,
      operatorToken,
      403,
    );
    const audit = await call<Out<"listAudit">>(
      "GET",
      `/audit?plantId=${plant.id}`,
      undefined,
      adminToken,
      200,
    );
    assert.ok(audit.items.length > 0);
    assert.ok(
      (
        await db.auditEvent.findFirstOrThrow({
          where: { plantId: plant.id, action: "INSPECTION_SUBMITTED" },
        })
      ).requestId,
      "Audit must carry the server HTTP request ID",
    );
    await call(
      "PATCH",
      `/users/${user.id}/plants/${plant.id}`,
      { expectedVersion: 1, active: false },
      adminToken,
      200,
    );
    await call(
      "POST",
      `/plants/${plant.id}/inspections`,
      body,
      operatorToken,
      404,
      { "Idempotency-Key": submissionKey },
    );
  } finally {
    await app.close();
  }
}
