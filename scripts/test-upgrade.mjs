import { PrismaClient } from "@prisma/client";
import { randomUUID, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
  mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { isolatedUrl } from "./sql-url.mjs";
if (process.env.BPS_INTEGRATION_CONFIRM !== "fresh-isolated-db")
  throw Error("Explicit isolated SQL confirmation required");
const name = "bps_upgrade_test_" + randomBytes(6).toString("hex");
const url = isolatedUrl(process.env.DATABASE_URL ?? "", name);
const admin = new PrismaClient(),
  db = new PrismaClient({ datasourceUrl: url }),
  tmp = mkdtempSync(join(tmpdir(), "bps-upgrade-"));
const output = "docs/verification/upgrade-run/" + name;
mkdirSync(output, { recursive: true });
writeFileSync(
  join(output, "result.json"),
  JSON.stringify(
    { status: "running", database: name, startedAt: new Date().toISOString() },
    null,
    2,
  ) + "\n",
);
const cli = resolve("node_modules/prisma/build/index.js"),
  schema = join(tmp, "schema.prisma");
function prisma(args, label, expected = 0) {
  const r = spawnSync(process.execPath, [cli, ...args, "--schema", schema], {
    env: { ...process.env, DATABASE_URL: url },
    encoding: "utf8",
  });
  writeFileSync(
    join(output, label + ".log"),
    (r.stdout + r.stderr).trim() + "\n",
  );
  if ((expected === 0 && r.status !== 0) || (expected !== 0 && r.status === 0))
    throw Error("Unexpected Prisma result: " + label);
}
try {
  // Never drop or reset a pre-existing database. Generated name is strictly whitelisted.
  await admin.$executeRawUnsafe(`CREATE DATABASE [${name}]`);
  cpSync("prisma/schema.prisma", schema);
  mkdirSync(join(tmp, "migrations"));
  cpSync(
    "prisma/migrations/migration_lock.toml",
    join(tmp, "migrations/migration_lock.toml"),
  );
  for (const migration of [
    "202606230001_foundation",
    "202606260002_domain",
    "202606270003_assignment_history",
    "202606290004_task_identity",
    "202606290005_execution_start",
    "202606290006_reading_exceptions",
  ])
    cpSync(
      "prisma/migrations/" + migration,
      join(tmp, "migrations", migration),
      { recursive: true },
    );
  prisma(["migrate", "deploy"], "01-baseline");
  const plantId = randomUUID(),
    performerId = randomUUID(),
    reportId = randomUUID();
  await db.$executeRaw`INSERT INTO dbo.Plant(id,code,name,timeZone) VALUES(${plantId},'UPGRADE','Legacy plant','UTC')`;
  await db.$executeRaw`INSERT INTO dbo.[User](id,tenantId,objectId,roleCode,displayName) VALUES(${performerId},${randomUUID()},${randomUUID()},'ADMIN','Legacy performer')`;
  await db.$executeRaw`INSERT INTO dbo.Inspection(id,plantId,businessDate,performerId,submissionKey,requestHash) VALUES(${reportId},${plantId},'2026-11-18',${performerId},${randomUUID()},${"a".repeat(64)})`;
  const legacyDeviceId=randomUUID(), legacyQr=randomUUID();
  await db.$executeRaw`INSERT INTO dbo.Device(id,plantId,code,name,qrIdentifier) VALUES(${legacyDeviceId},${plantId},'LEGACY','Legacy device',${legacyQr})`;
  const seven = "202606300007_execution_workflow",
    eight = "202607020008_retained_reading";
  cpSync("prisma/migrations/" + seven, join(tmp, "migrations", seven), {
    recursive: true,
  });
  const file = join(tmp, "migrations", seven, "migration.sql"),
    original = readFileSync(file, "utf8");
  writeFileSync(
    file,
    original.replace(
      "COMMIT TRAN;",
      "THROW 51999, 'Injected migration failure', 1;\nCOMMIT TRAN;",
    ),
  );
  prisma(["migrate", "deploy"], "02-injected-failure", 1);
  const [column] =
    await db.$queryRaw`SELECT COL_LENGTH('dbo.Inspection','plantName') value`;
  const [guard] =
    await db.$queryRaw`SELECT is_disabled FROM sys.triggers WHERE name='Inspection_immutable'`;
  if (column.value !== null || !guard || guard.is_disabled)
    throw Error("Migration 007 did not roll back DDL/trigger state");
  prisma(
    ["migrate", "resolve", "--rolled-back", seven],
    "03-resolve-test-failure",
  );
  writeFileSync(file, original);
  cpSync("prisma/migrations/" + eight, join(tmp, "migrations", eight), {
    recursive: true,
  });
  cpSync("prisma/migrations/202607060009_ui_catalog",join(tmp,"migrations","202607060009_ui_catalog"),{recursive:true});
  cpSync("prisma/migrations/202607080010_schedule_exceptions",join(tmp,"migrations","202607080010_schedule_exceptions"),{recursive:true});
  cpSync("prisma/migrations/202607090011_future_task_version_correction",join(tmp,"migrations","202607090011_future_task_version_correction"),{recursive:true});
  cpSync("prisma/migrations/202607190012_fieldwork",join(tmp,"migrations","202607190012_fieldwork"),{recursive:true});
  const thirteen="202608030013_report_service_inspections";
  cpSync("prisma/migrations/"+thirteen,join(tmp,"migrations",thirteen),{recursive:true});
  const file13=join(tmp,"migrations",thirteen,"migration.sql"),original13=readFileSync(file13,"utf8");
  writeFileSync(file13,original13.replace("COMMIT TRAN;","THROW 51999, 'Injected 013 failure', 1;\nCOMMIT TRAN;"));
  prisma(["migrate","deploy"],"04-injected-013-failure",1);
  const [rolled13]=await db.$queryRaw`SELECT OBJECT_ID('dbo.ServiceInspection') objectId`;
  if(rolled13.objectId!==null)throw Error("Migration 013 did not roll back new tables");
  prisma(["migrate","resolve","--rolled-back",thirteen],"04-resolve-013-failure");
  writeFileSync(file13,original13);
  const fourteen="202608190014_reporting_notices_sharepoint";
  cpSync("prisma/migrations/"+fourteen,join(tmp,"migrations",fourteen),{recursive:true});
  const file14=join(tmp,"migrations",fourteen,"migration.sql"), original14=readFileSync(file14,"utf8");
  writeFileSync(file14,original14.replace("COMMIT TRAN;","THROW 51999, 'Injected 014 failure', 1;\nCOMMIT TRAN;"));
  prisma(["migrate","deploy"],"04-injected-014-failure",1);
  const [rolled14]=await db.$queryRaw`SELECT OBJECT_ID('dbo.Notice') objectId`;
  if(rolled14.objectId!==null)throw Error("Migration 014 did not roll back new tables");
  prisma(["migrate","resolve","--rolled-back",fourteen],"04-resolve-014-failure");
  writeFileSync(file14,original14);

  prisma(["migrate", "deploy"], "04-upgrade");
  const [serviceSchema] = await db.$queryRaw`SELECT COL_LENGTH('dbo.ServiceInspectionItem','faultId') value`;
  if(serviceSchema.value!==16)throw Error("Migration 013 missing");
  prisma(["migrate", "deploy"], "05-idempotent-deploy");
  const upgradedDevice=await db.device.findUniqueOrThrow({where:{id:legacyDeviceId}});
  if(upgradedDevice.qrIdentifier!==legacyQr || upgradedDevice.qrCode!=="UPGRADE00001") throw Error("QR backfill changed device identity or code mismatch");
  const [fieldwork] = await db.$queryRaw`SELECT COL_LENGTH('dbo.DailyGroupExecution','qrRequired') qr, COL_LENGTH('dbo.SyncReceipt','requestHash') receipt`;
  if(fieldwork.qr!==1||fieldwork.receipt!==64)throw Error("Migration 012 missing");
  const row = await db.inspection.findUniqueOrThrow({
    where: { id: reportId },
  });
  if (
    row.plantName !== "Legacy plant" ||
    row.performerName !== "Legacy performer" ||
    row.timeZone !== "UTC" || row.performerEmail !== null
  )
    throw Error("Legacy backfill mismatch");
  const [retained] =
    await db.$queryRaw`SELECT COL_LENGTH('dbo.InspectionResult','retainedReadingId') value`;
  if (retained.value !== 16) throw Error("Migration 008 missing");
  writeFileSync(
    join(output, "result.json"),
    JSON.stringify(
      {
        status: "passed",
        database: name,
        verifiedAt: new Date().toISOString(),
        baseline: 6,
        target: 14,
        ddlRollback: true,
        legacyBackfill: true,
        repeatedDeploy: true,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    "Real SQL upgrade and rollback verification passed. Disposable target retained: " +
      name,
  );
} catch {
  writeFileSync(
    join(output, "result.json"),
    JSON.stringify(
      { status: "failed", database: name, endedAt: new Date().toISOString() },
      null,
      2,
    ) + "\n",
  );
  console.error(
    "Upgrade test failed; inspect its local logs. No successful SQL result is asserted.",
  );
  process.exitCode = 1;
} finally {
  await admin.$disconnect();
  await db.$disconnect();
  rmSync(tmp, { recursive: true, force: true });
}
