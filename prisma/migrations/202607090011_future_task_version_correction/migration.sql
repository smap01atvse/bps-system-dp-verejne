-- Existing 001-010 migrations remain unchanged. DDL is atomic on SQL Server.
SET XACT_ABORT ON;
BEGIN TRY
BEGIN TRAN;
DROP TRIGGER dbo.TaskVersion_immutable;
EXEC(N'CREATE TRIGGER dbo.TaskVersion_no_delete ON dbo.TaskVersion
INSTEAD OF DELETE AS
BEGIN
  THROW 51002, ''Task definitions cannot be deleted'', 1;
END');
EXEC(N'CREATE TRIGGER dbo.TaskVersion_future_correction ON dbo.TaskVersion
AFTER UPDATE AS
BEGIN
  SET NOCOUNT ON;
  -- ID and owning task cannot change, including multi-row UPDATE statements.
  IF EXISTS (
    SELECT 1 FROM inserted i FULL OUTER JOIN deleted d ON i.id=d.id
    WHERE i.id IS NULL OR d.id IS NULL OR i.taskId<>d.taskId
       OR CONVERT(bigint,i.revision)<>CONVERT(bigint,d.revision)+1
  )
    THROW 51002, ''Invalid task definition identity or revision'', 1;
  -- I1 supports these IANA zones for corrections. Never assume UTC for an
  -- unknown zone; other zones require an explicit Windows-zone mapping.
  IF EXISTS (
    SELECT 1 FROM deleted d JOIN dbo.Task t ON t.id=d.taskId
    JOIN dbo.Plant p ON p.id=t.plantId
    WHERE p.timeZone COLLATE Latin1_General_100_BIN2 NOT IN
      (N''Europe/Prague'',N''UTC'',N''Etc/UTC'')
  )
    THROW 51002, ''Unsupported time zone for future correction'', 1;
  IF EXISTS (
    SELECT 1 FROM inserted i JOIN deleted d ON d.id=i.id
    JOIN dbo.Task t ON t.id=d.taskId JOIN dbo.Plant p ON p.id=t.plantId
    CROSS APPLY (SELECT CONVERT(date,
      (SYSUTCDATETIME() AT TIME ZONE ''UTC'') AT TIME ZONE
        (CASE WHEN p.timeZone=N''Europe/Prague''
          THEN N''Central Europe Standard Time'' ELSE N''UTC'' END)
    ) AS localDay) c
    WHERE d.effectiveFromDate<=c.localDay OR i.effectiveFromDate<=c.localDay
  )
    THROW 51002, ''Effective definitions are immutable'', 1;
  IF EXISTS (
    SELECT 1 FROM deleted d
    JOIN dbo.TaskOccurrence o WITH (UPDLOCK,HOLDLOCK) ON o.taskVersionId=d.id
  )
    THROW 51002, ''Used definitions are immutable'', 1;
  IF EXISTS (
    SELECT 1 FROM inserted i JOIN deleted d ON d.id=i.id
    JOIN dbo.TaskVersion v WITH (UPDLOCK,HOLDLOCK)
      ON v.taskId=d.taskId AND v.id<>d.id
    WHERE v.revision>d.revision OR v.effectiveFromDate>=i.effectiveFromDate
  )
    THROW 51002, ''Only the last future definition can be corrected in order'', 1;
END');
COMMIT;
END TRY
BEGIN CATCH
IF @@TRANCOUNT>0 ROLLBACK;
THROW;
END CATCH;
