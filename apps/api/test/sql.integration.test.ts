import { verifyReportingSql } from "./reporting-sql";
import { verifyServiceSql } from "./service-sql";
import { verifyFieldworkSql } from "./fieldwork-sql";
import { verifyScheduleExceptionsSql } from "./schedule-exceptions-sql";
import { verifyHttpSql } from "./http-sql";
import { verifyRuntimeSql } from "./runtime-sql";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Database } from "../src/database";
import { verifyWorkflowSql } from "./workflow-sql";
import { verifyReadingsSql } from "./readings-sql";
import { verifyExecutionsSql } from "./executions-sql";
import { verifyTasksSql } from "./tasks-sql";
import { verifyCatalogSql } from "./catalog-sql";
import { verifyDomainSql } from "./domain-sql";
import { bootstrapAdmin } from "../src/bootstrap-admin";
// No implicit skip and no destructive cleanup: use a freshly migrated dedicated database.
test("SQL Server: migration integrity and simultaneous bootstrap", async () => {
  assert.equal(
    process.env.BPS_INTEGRATION_CONFIRM,
    "fresh-isolated-db",
    "Set BPS_INTEGRATION_CONFIRM for a NEW isolated test database",
  );
  assert.match(
    process.env.DATABASE_URL ?? "",
    /;database=bps_test(?:;|$)/i,
    "Only bps_test accepted",
  );
  const db = new Database();
  try {
    const selected = await db.$queryRaw<
      { name: string }[]
    >`SELECT DB_NAME() name`;
    assert.equal(
      selected[0]!.name.toLowerCase(),
      "bps_test",
      "Actual connected database must be isolated bps_test",
    );
    assert.equal(
      await db.user.count(),
      0,
      "Use a fresh database, this test leaves audit evidence",
    );
    assert.equal(await db.bootstrap.count(), 0);
    assert.equal(
      await db.role.count(),
      5,
      "Migration must seed exactly five roles",
    );
    await assert.rejects(db.role.create({ data: { code: "SUPERUSER" } }));
    await assert.rejects(db.bootstrap.create({ data: { id: 2 } }));
    await assert.rejects(
      db.user.create({
        data: {
          tenantId: randomUUID(),
          objectId: randomUUID(),
          roleCode: "INVALID",
        },
      }),
    );
    const identity = { tenantId: randomUUID(), objectId: randomUUID() };
    const attempts = await Promise.allSettled([
      bootstrapAdmin(db, identity),
      bootstrapAdmin(db, identity),
    ]);
    assert.equal(attempts.filter((a) => a.status === "fulfilled").length, 1);
    assert.equal(await db.user.count(), 1);
    assert.equal(await db.bootstrap.count(), 1);
    assert.equal(await db.auditEvent.count(), 1);
    await assert.rejects(
      bootstrapAdmin(db, { tenantId: randomUUID(), objectId: randomUUID() }),
    );
    await assert.rejects(
      db.user.create({ data: { ...identity, roleCode: "OPERATOR" } }),
    );
    await assert.rejects(db.auditEvent.deleteMany());
    await assert.rejects(
      db.auditEvent.updateMany({ data: { action: "REWRITE" } }),
    );
    const original = await db.user.findFirstOrThrow();
    await assert.rejects(
      db.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: original.id },
          data: { active: false },
        });
        throw new Error("simulate failure");
      }),
    );
    assert.equal(
      (await db.user.findUniqueOrThrow({ where: { id: original.id } })).active,
      true,
    );
    await verifyCatalogSql(db, identity);
    await verifyTasksSql(db, identity);
    await verifyExecutionsSql(db, identity);
    await verifyReadingsSql(db, identity);
    await verifyWorkflowSql(db, identity);
    await verifyHttpSql(db, identity);
    await verifyScheduleExceptionsSql(db, identity);
    await verifyFieldworkSql(db, identity);
    await verifyServiceSql(db, identity);
    await verifyReportingSql(db, identity);
    await verifyRuntimeSql(db);
    await verifyDomainSql(db, identity);
  } finally {
    await db.$disconnect();
  }
});
