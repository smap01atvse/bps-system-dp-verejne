SET XACT_ABORT ON;
BEGIN TRY
BEGIN TRAN;
ALTER TABLE dbo.DailyGroupExecution ADD qrRequired BIT NOT NULL CONSTRAINT Execution_qrRequired_df DEFAULT 0;
CREATE TABLE dbo.DeviceVerification (
 id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
 executionId UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.DailyGroupExecution(id),
 deviceId UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.Device(id),
 actorId UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.[User](id),
 verifiedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
 CONSTRAINT Verification_execution_device UNIQUE(executionId,deviceId)
);
CREATE TABLE dbo.FieldAttachment (
 id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
 deviceId UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.Device(id),
 occurrenceId UNIQUEIDENTIFIER NULL REFERENCES dbo.TaskOccurrence(id),
 kind NVARCHAR(16) NOT NULL,
 title NVARCHAR(160) NOT NULL,
 mime NVARCHAR(40) NOT NULL,
 content VARBINARY(MAX) NOT NULL,
 sha256 CHAR(64) NOT NULL,
 actorId UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.[User](id),
 createdAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
 CONSTRAINT Attachment_kind CHECK ((kind=N'CONTROL' AND occurrenceId IS NOT NULL) OR (kind=N'REFERENCE' AND occurrenceId IS NULL)),
 CONSTRAINT Attachment_mime CHECK (mime IN (N'image/jpeg',N'image/png')),
 CONSTRAINT Attachment_size CHECK (DATALENGTH(content) BETWEEN 8 AND 262144)
);
CREATE INDEX Attachment_device ON dbo.FieldAttachment(deviceId,kind);
CREATE INDEX Attachment_occurrence ON dbo.FieldAttachment(occurrenceId);
CREATE TABLE dbo.DeviceDocument (
 id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
 deviceId UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.Device(id),
 title NVARCHAR(160) NOT NULL, url NVARCHAR(2000) NOT NULL,
 actorId UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.[User](id),
 createdAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE INDEX Document_device ON dbo.DeviceDocument(deviceId);
CREATE TABLE dbo.SyncReceipt (
 id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
 executionId UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.DailyGroupExecution(id),
 actorId UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.[User](id),
 requestHash CHAR(64) NOT NULL,
 createdAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
EXEC(N'CREATE TRIGGER dbo.Execution_qr_policy ON dbo.DailyGroupExecution AFTER UPDATE AS BEGIN
 IF EXISTS(SELECT 1 FROM inserted i JOIN deleted d ON i.id=d.id WHERE i.qrRequired<>d.qrRequired)
 THROW 51002,''QR policy cannot change after execution starts'',1; END');
EXEC(N'CREATE TRIGGER dbo.Verification_immutable ON dbo.DeviceVerification INSTEAD OF UPDATE,DELETE AS BEGIN THROW 51002,''Verification is immutable'',1; END');
EXEC(N'CREATE TRIGGER dbo.Attachment_immutable ON dbo.FieldAttachment INSTEAD OF UPDATE,DELETE AS BEGIN THROW 51002,''Attachment is immutable'',1; END');
EXEC(N'CREATE TRIGGER dbo.Document_immutable ON dbo.DeviceDocument INSTEAD OF UPDATE,DELETE AS BEGIN THROW 51002,''Document is immutable'',1; END');
EXEC(N'CREATE TRIGGER dbo.SyncReceipt_immutable ON dbo.SyncReceipt INSTEAD OF UPDATE,DELETE AS BEGIN THROW 51002,''Sync receipt is immutable'',1; END');
COMMIT;
END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;
