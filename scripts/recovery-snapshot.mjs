import { dirname } from "node:path";
import { PrismaClient } from "@prisma/client";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const mode = process.argv[2],
  file = process.argv[3];
if (!["capture", "verify"].includes(mode) || !file)
  throw Error("Use capture|verify manifest.json");
const db = new PrismaClient();
try {
  const [name] = await db.$queryRaw`SELECT DB_NAME() name`;
  if (mode === "verify" && !/^bps_restore_[A-Za-z0-9_]+$/.test(name.name))
    throw Error(
      "Verification is allowed only on an isolated bps_restore_ database",
    );
  const tables = [
    "Role",
    "User",
    "Bootstrap",
    "AuditEvent",
    "Plant",
    "UserPlant",
    "Location",
    "Device",
    "TaskGroup",
    "TaskGroupAssignment",
    "Task",
    "TaskVersion",
    "Inspection",
    "DailyGroupExecution",
    "TaskOccurrence",
    "TaskScheduleException",
    "DeviceReading",
    "InspectionResult",
    "DeviceVerification", "FieldAttachment", "DeviceDocument", "SyncReceipt",
    "ReportReview",
    "ConfirmedFault", "ServiceInspection", "ServiceInspectionItem", "Notice", "ExportArtifact", "SharePointDelivery", "SharePointAttempt", "NotificationEvent", "NotificationDelivery", "NotificationAttempt",
  ];
  const data = await db.$transaction(
    async (tx) => {
      const counts = {};
      for (const table of tables) {
        const rows = await tx.$queryRawUnsafe(`SELECT * FROM dbo.[${table}]`);
        if (rows.length > 100000)
          throw Error(
            "Use a separately approved large-dataset capture procedure",
          );
        const serial = rows
          .map((row) =>
            JSON.stringify(row, (_, value) =>
              typeof value === "bigint" ? value.toString() : value,
            ),
          )
          .sort();
        counts[table] = {
          count: rows.length,
          sha256: createHash("sha256")
            .update(JSON.stringify(serial))
            .digest("hex"),
        };
      }
      const migrations =
        await tx.$queryRaw`SELECT migration_name,checksum,finished_at FROM dbo._prisma_migrations WHERE rolled_back_at IS NULL ORDER BY migration_name`;
      const disabled =
        await tx.$queryRaw`SELECT name FROM sys.triggers WHERE is_disabled=1`;
      const broken =
        await tx.$queryRaw`SELECT 'result' kind FROM dbo.InspectionResult r LEFT JOIN dbo.TaskOccurrence o ON o.id=r.occurrenceId WHERE o.id IS NULL UNION ALL SELECT 'execution' FROM dbo.DailyGroupExecution e LEFT JOIN dbo.Inspection i ON i.id=e.inspectionId WHERE e.state='SUBMITTED' AND i.id IS NULL UNION ALL SELECT 'reading' FROM dbo.InspectionResult r LEFT JOIN dbo.DeviceReading d ON d.id=r.readingId AND d.deviceId=r.deviceId WHERE r.readingId IS NOT NULL AND d.id IS NULL`;
      const untrusted =
        await tx.$queryRaw`SELECT name FROM sys.foreign_keys WHERE is_disabled=1 OR is_not_trusted=1 UNION ALL SELECT name FROM sys.check_constraints WHERE is_disabled=1 OR is_not_trusted=1`;
      if (
        untrusted.length ||
        disabled.length ||
        broken.length ||
        migrations.some((m) => !m.finished_at)
      )
        throw Error("Integrity or migration checks failed");
      return { counts, migrations };
    },
    { isolationLevel: "Serializable", timeout: 60000 },
  );
  if (mode === "capture") {
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    writeFileSync(
      file,
      JSON.stringify(
        {
          capturedAt: new Date().toISOString(),
          sourceDatabase: name.name,
          ...data,
        },
        null,
        2,
      ) + "\n",
    );
  } else {
    const expected = JSON.parse(readFileSync(file, "utf8"));
    if (
      JSON.stringify(data.counts) !== JSON.stringify(expected.counts) ||
      JSON.stringify(data.migrations) !== JSON.stringify(expected.migrations)
    )
      throw Error(
        "Recovered state differs from the recorded quiescent baseline",
      );
    console.log(
      JSON.stringify({
        event: "restore_verification",
        database: name.name,
        verifiedAt: new Date().toISOString(),
        status: "passed",
        baseline: file,
      }),
    );
  }
} catch {
  console.error(
    "Recovery verification failed; check the isolated target, baseline and integrity. No restore success is recorded.",
  );
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
