BEGIN TRY
BEGIN TRAN;
ALTER TABLE dbo.DeviceReading ADD decreaseAllowed BIT NOT NULL CONSTRAINT DeviceReading_decreaseAllowed_df DEFAULT 0;
-- Compile the CHECK only after ADD COLUMN has executed in this transaction.
EXEC(N'ALTER TABLE dbo.DeviceReading ADD CONSTRAINT Reading_decrease_reason CHECK (decreaseAllowed=0 OR (reason IS NOT NULL AND LEN(LTRIM(RTRIM(reason)))>0))');
EXEC(N'CREATE TRIGGER dbo.TR_Reading_CorrectionTime ON dbo.DeviceReading AFTER INSERT AS
BEGIN
 IF EXISTS (SELECT 1 FROM inserted i JOIN dbo.DeviceReading p ON p.id=i.replacesReadingId
 WHERE i.recordedAt<p.recordedAt OR i.observedAt<>p.observedAt)
 THROW 51014, ''Correction must preserve the original observation time and follow its predecessor'', 1;
END');
COMMIT TRAN;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK TRAN;
 THROW;
END CATCH;
