import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Database } from "../src/database";
/** Real SQL principal permissions, not an application-role mock. Isolated bps_test only. */
export async function verifyRuntimeSql(db: Database) {
  const script = readFileSync(
    resolve(process.cwd(), "../../scripts/runtime-permissions.sql"),
    "utf8",
  );
  await db.$executeRawUnsafe(script);
  await db.$executeRawUnsafe(
    "IF DATABASE_PRINCIPAL_ID(N'bps_runtime_probe') IS NULL CREATE USER [bps_runtime_probe] WITHOUT LOGIN; ALTER ROLE bps_runtime ADD MEMBER [bps_runtime_probe];",
  );
  const permissions = await db.$queryRawUnsafe<
    {
      auditUpdate: number;
      ddl: number;
      resultWrite: number;
      inspectionInsert: number;
      migrationsRead: number;
    }[]
  >(`EXECUTE AS USER='bps_runtime_probe';
 BEGIN TRY
 SELECT HAS_PERMS_BY_NAME('dbo.AuditEvent','OBJECT','UPDATE') auditUpdate,HAS_PERMS_BY_NAME('dbo','SCHEMA','ALTER') ddl,HAS_PERMS_BY_NAME('dbo.InspectionResult','OBJECT','UPDATE') resultWrite,HAS_PERMS_BY_NAME('dbo.Inspection','OBJECT','INSERT') inspectionInsert,HAS_PERMS_BY_NAME('dbo._prisma_migrations','OBJECT','SELECT') migrationsRead;
 REVERT;
 END TRY BEGIN CATCH REVERT; THROW; END CATCH;`);
  assert.equal(permissions[0]!.auditUpdate, 0);
  assert.equal(permissions[0]!.ddl, 0);
  assert.equal(permissions[0]!.resultWrite, 1);
  assert.equal(permissions[0]!.inspectionInsert, 1);
  assert.equal(permissions[0]!.migrationsRead, 0);
  // Verify the locking read needed by EVERY runtime mutation without granting Bootstrap writes.
  await db.$executeRawUnsafe(`EXECUTE AS USER='bps_runtime_probe'; BEGIN TRY
 BEGIN TRAN; SELECT id FROM dbo.Bootstrap WITH(UPDLOCK,HOLDLOCK) WHERE id=1; ROLLBACK TRAN; REVERT;
 END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRAN; REVERT; THROW; END CATCH;`);
  for (const statement of [
    "DELETE FROM dbo.Notice",
    "UPDATE dbo.ExportArtifact SET filename=N'FORGED'",
    "DELETE FROM dbo.SharePointAttempt",
    "UPDATE dbo.AuditEvent SET action='FORGED'",
    "DELETE FROM dbo.Inspection",
    "DELETE FROM dbo.ServiceInspection",
    "UPDATE dbo.ServiceInspectionItem SET note=N'FORGED'",
    "DELETE FROM dbo.NotificationEvent",
    "UPDATE dbo.ReportReview SET comment=N'FORGED'",
    "UPDATE dbo.Bootstrap SET id=id",
    "CREATE TABLE dbo.__forbidden(id int)",
  ]) {
    // Always REVERT in this single batch, including after expected permission errors.
    const result = await db.$queryRawUnsafe<{ denied: number }[]>(
      `EXECUTE AS USER='bps_runtime_probe'; BEGIN TRY ${statement}; REVERT; SELECT 0 denied; END TRY BEGIN CATCH REVERT; SELECT 1 denied; END CATCH;`,
    );
    assert.equal(result[0]!.denied, 1, statement);
  }
  // Migration 011: the restricted principal may correct an unused future
  // definition, but the SQL trigger still protects an already used one.
  const taskPlant = await db.plant.findUniqueOrThrow({where:{code:"I106"}});
  const future = await db.taskVersion.findFirstOrThrow({
    where: { task: { plantId: taskPlant.id } }, orderBy: { revision: "desc" },
  });
  const corrected = await db.$queryRaw<{ revision: number }[]>`
    EXECUTE AS USER='bps_runtime_probe'; BEGIN TRY
    BEGIN TRAN;
    UPDATE dbo.TaskVersion SET name=N'Runtime correction',revision=revision+1 WHERE id=${future.id};
    SELECT revision FROM dbo.TaskVersion WHERE id=${future.id};
    ROLLBACK TRAN; REVERT;
    END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRAN; REVERT; THROW; END CATCH;`;
  assert.equal(corrected[0]?.revision, future.revision + 1);
  assert.equal((await db.taskVersion.findUniqueOrThrow({where:{id:future.id}})).revision, future.revision);
  const used = await db.taskOccurrence.findFirstOrThrow();
  const refused = await db.$queryRaw<{ denied: number }[]>`
    EXECUTE AS USER='bps_runtime_probe'; BEGIN TRY
    BEGIN TRAN;
    UPDATE dbo.TaskVersion SET name=N'Forbidden rewrite',revision=revision+1 WHERE id=${used.taskVersionId};
    ROLLBACK TRAN; REVERT; SELECT 0 denied;
    END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRAN; REVERT; SELECT 1 denied; END CATCH;`;
  assert.equal(refused[0]?.denied, 1);
  // 007/008 DDL rollback model: a later failure must also re-enable an immutable trigger.
  await assert.rejects(
    db.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(
        "ALTER TABLE dbo.Inspection ADD __rollback_probe INT NULL",
      );
      await tx.$executeRawUnsafe(
        "DISABLE TRIGGER dbo.Inspection_immutable ON dbo.Inspection",
      );
      throw new Error("Injected migration failure");
    }),
  );
  const probe = await db.$queryRaw<
    { count: number }[]
  >`SELECT COUNT(*) count FROM sys.columns WHERE object_id=OBJECT_ID('dbo.Inspection') AND name='__rollback_probe'`;
  assert.equal(probe[0]!.count, 0);
  const triggers = await db.$queryRaw<
    { name: string; is_disabled: boolean }[]
  >`SELECT name,is_disabled FROM sys.triggers WHERE name IN ('Inspection_immutable','Result_protect','TR_Execution_Workflow','TR_Result_Identity','TR_Result_RetainedReading')`;
  assert.equal(triggers.length, 5);
  assert.ok(triggers.every((t) => !t.is_disabled));
}
