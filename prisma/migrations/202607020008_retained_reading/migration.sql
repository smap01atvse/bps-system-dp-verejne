BEGIN TRY
BEGIN TRAN;
-- No value is copied: clearing a draft retains only the authoritative reading FK.
ALTER TABLE dbo.InspectionResult ADD retainedReadingId UNIQUEIDENTIFIER NULL;
-- Backfill needs the historical protection temporarily disabled within this DDL transaction.
DISABLE TRIGGER dbo.Result_protect ON dbo.InspectionResult;
EXEC(N'UPDATE dbo.InspectionResult SET retainedReadingId=readingId WHERE readingId IS NOT NULL');
ENABLE TRIGGER dbo.Result_protect ON dbo.InspectionResult;
EXEC(N'ALTER TABLE dbo.InspectionResult ADD CONSTRAINT Result_retained_reading_fk FOREIGN KEY (retainedReadingId,deviceId) REFERENCES dbo.DeviceReading(id,deviceId)');
EXEC(N'CREATE UNIQUE INDEX Result_one_retained_reading ON dbo.InspectionResult(retainedReadingId) WHERE retainedReadingId IS NOT NULL');
EXEC(N'CREATE TRIGGER dbo.TR_Result_RetainedReading ON dbo.InspectionResult AFTER INSERT, UPDATE AS
BEGIN
 IF EXISTS (SELECT 1 FROM inserted WHERE readingId IS NOT NULL AND (retainedReadingId IS NULL OR retainedReadingId<>readingId))
 THROW 51018, ''Authoritative reading must also be retained'', 1;
END');
COMMIT TRAN;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK TRAN;
 THROW;
END CATCH;
