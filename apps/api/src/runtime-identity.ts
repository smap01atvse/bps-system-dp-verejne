import { Database } from "./database";
/** A deployment identity must never become the production API connection. */
export async function verifyRuntimeIdentity(db: Pick<Database, "$queryRaw">) {
  const rows = await db.$queryRaw<
    {
      noticeColumn:number|null;
      exportColumn:number|null;
      serviceColumn:number|null;
      serviceInspectionColumn:number|null;
      runtimeRole: number;
      ownerRole: number;
      controlDb: number;
      alterSchema: number;
      migrationWrite: number;
      retainedColumn: number | null;
      qrCodeColumn: number | null;
      performerEmailColumn: number | null;
      fieldworkColumn: number | null;
      syncColumn: number | null;
      scheduleExceptionColumn: number | null;
    }[]
  >`SELECT COL_LENGTH('dbo.Notice','version') noticeColumn,COL_LENGTH('dbo.ExportArtifact','sha256') exportColumn,COL_LENGTH('dbo.ServiceInspectionItem','faultId') serviceInspectionColumn,COL_LENGTH('dbo.ConfirmedFault','state') serviceColumn,COL_LENGTH('dbo.DailyGroupExecution','qrRequired') fieldworkColumn,COL_LENGTH('dbo.SyncReceipt','requestHash') syncColumn,IS_ROLEMEMBER('bps_runtime') runtimeRole,IS_ROLEMEMBER('db_owner') ownerRole,HAS_PERMS_BY_NAME(DB_NAME(),'DATABASE','CONTROL') controlDb,HAS_PERMS_BY_NAME('dbo','SCHEMA','ALTER') alterSchema,HAS_PERMS_BY_NAME('dbo._prisma_migrations','OBJECT','UPDATE') migrationWrite,COL_LENGTH('dbo.InspectionResult','retainedReadingId') retainedColumn,COL_LENGTH('dbo.Device','qrCode') qrCodeColumn,COL_LENGTH('dbo.Inspection','performerEmail') performerEmailColumn,COL_LENGTH('dbo.TaskScheduleException','taskId') scheduleExceptionColumn`;
  const r = rows[0];
  if (
    !r ||
    r.noticeColumn !== 4 ||
    r.exportColumn !== 64 ||
    r.serviceColumn !== 24 ||
    r.serviceInspectionColumn !== 16 ||
    r.runtimeRole !== 1 ||
    r.ownerRole !== 0 ||
    r.controlDb !== 0 ||
    r.alterSchema !== 0 ||
    r.migrationWrite !== 0 ||
    r.retainedColumn !== 16 ||
    r.qrCodeColumn !== 80 ||
    r.performerEmailColumn !== 508 ||
    r.fieldworkColumn !== 1 ||
    r.syncColumn !== 64 ||
    r.scheduleExceptionColumn !== 16
  )
    throw new Error("Restricted runtime identity and current schema required");
}
