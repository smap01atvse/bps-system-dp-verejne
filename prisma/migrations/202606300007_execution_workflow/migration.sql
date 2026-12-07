BEGIN TRY
BEGIN TRAN;
ALTER TABLE dbo.Inspection ADD plantName NVARCHAR(160) NOT NULL CONSTRAINT Inspection_plantName_df DEFAULT N'';
ALTER TABLE dbo.Inspection ADD performerName NVARCHAR(160) NOT NULL CONSTRAINT Inspection_performerName_df DEFAULT N'';
ALTER TABLE dbo.Inspection ADD timeZone NVARCHAR(80) NOT NULL CONSTRAINT Inspection_timeZone_df DEFAULT N'UTC';
-- Existing reports are immutable: backfill only the newly added metadata, inside this migration.
DISABLE TRIGGER dbo.Inspection_immutable ON dbo.Inspection;
EXEC(N'UPDATE i SET plantName=p.name, performerName=u.displayName, timeZone=p.timeZone FROM dbo.Inspection i JOIN dbo.Plant p ON p.id=i.plantId JOIN dbo.[User] u ON u.id=i.performerId');
ENABLE TRIGGER dbo.Inspection_immutable ON dbo.Inspection;
EXEC(N'CREATE TRIGGER dbo.TR_Execution_Workflow ON dbo.DailyGroupExecution AFTER INSERT, UPDATE AS
BEGIN
 IF EXISTS (SELECT 1 FROM inserted i LEFT JOIN deleted d ON d.id=i.id WHERE
   (d.id IS NULL AND i.state<>N''DRAFT'') OR
   (d.id IS NOT NULL AND (i.version<>d.version+1 OR NOT (
    (d.state=N''DRAFT'' AND i.state IN (N''DRAFT'',N''READY'')) OR
    (d.state=N''READY'' AND i.state IN (N''DRAFT'',N''SUBMITTED''))))) OR
   (d.state=N''READY'' AND i.state=N''SUBMITTED'' AND i.readyAt<>d.readyAt))
 THROW 51015, ''Invalid execution transition or version'', 1;
 IF EXISTS (SELECT 1 FROM inserted i WHERE i.state IN (N''READY'',N''SUBMITTED'') AND (
   NOT EXISTS (SELECT 1 FROM dbo.TaskOccurrence o JOIN dbo.InspectionResult r ON r.occurrenceId=o.id WHERE o.executionId=i.id AND r.outcome IS NOT NULL) OR
   EXISTS (SELECT 1 FROM dbo.TaskOccurrence o LEFT JOIN dbo.InspectionResult r ON r.occurrenceId=o.id WHERE o.executionId=i.id AND o.required=1 AND r.outcome IS NULL) OR
   EXISTS (SELECT 1 FROM dbo.TaskOccurrence o JOIN dbo.TaskVersion v ON v.id=o.taskVersionId JOIN dbo.InspectionResult r ON r.occurrenceId=o.id WHERE o.executionId=i.id AND r.outcome IS NOT NULL AND (
     (r.outcome=N''INFO'' AND (r.numericValue IS NOT NULL OR r.readingId IS NOT NULL)) OR
     (r.outcome<>N''INFO'' AND ((v.valueKind=N''NONE'' AND (r.numericValue IS NOT NULL OR r.readingId IS NOT NULL)) OR
      (v.valueKind=N''NUMBER'' AND (r.numericValue IS NULL OR r.readingId IS NOT NULL OR r.numericValue<>ROUND(r.numericValue,v.scale))) OR
      (v.valueKind=N''HOURS'' AND (r.readingId IS NULL OR r.numericValue IS NOT NULL))))))))
 THROW 51016, ''Execution results are incomplete or inconsistent'', 1;
END');
ALTER TABLE dbo.InspectionResult ADD CONSTRAINT Result_empty_value CHECK (outcome IS NOT NULL OR (numericValue IS NULL AND readingId IS NULL));
EXEC(N'CREATE TRIGGER dbo.TR_Result_Identity ON dbo.InspectionResult AFTER UPDATE AS
BEGIN
 IF EXISTS (SELECT 1 FROM deleted d LEFT JOIN inserted i ON i.id=d.id WHERE i.id IS NULL OR i.occurrenceId<>d.occurrenceId OR i.deviceId<>d.deviceId)
 THROW 51017, ''Result identity is immutable'', 1;
END');
COMMIT TRAN;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK TRAN;
 THROW;
END CATCH;
