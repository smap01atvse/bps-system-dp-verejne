SET XACT_ABORT ON;
BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[Notice] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [deviceId] UNIQUEIDENTIFIER,
    [title] NVARCHAR(160) NOT NULL,
    [text] NVARCHAR(4000) NOT NULL,
    [priority] VARCHAR(8) NOT NULL,
    [state] VARCHAR(12) NOT NULL,
    [validFrom] DATETIME2 NOT NULL,
    [validUntil] DATETIME2,
    [createdBy] UNIQUEIDENTIFIER NOT NULL,
    [updatedBy] UNIQUEIDENTIFIER NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Notice_createdAt_df] DEFAULT SYSUTCDATETIME(),
    [updatedAt] DATETIME2 NOT NULL CONSTRAINT [Notice_updatedAt_df] DEFAULT SYSUTCDATETIME(),
    [version] INT NOT NULL CONSTRAINT [Notice_version_df] DEFAULT 1,
    CONSTRAINT [Notice_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[ExportArtifact] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [actorId] UNIQUEIDENTIFIER NOT NULL,
    [mode] VARCHAR(8) NOT NULL,
    [fromDate] DATE NOT NULL,
    [toDate] DATE NOT NULL,
    [filename] NVARCHAR(160) NOT NULL,
    [data] VARBINARY(max) NOT NULL,
    [sha256] CHAR(64) NOT NULL,
    [requestHash] CHAR(64) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [ExportArtifact_createdAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [ExportArtifact_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[SharePointDelivery] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [exportId] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [actorId] UNIQUEIDENTIFIER NOT NULL,
    [driveId] NVARCHAR(200) NOT NULL,
    [folderId] NVARCHAR(200) NOT NULL,
    [state] VARCHAR(12) NOT NULL CONSTRAINT [SharePointDelivery_state_df] DEFAULT 'PENDING',
    [attempts] INT NOT NULL CONSTRAINT [SharePointDelivery_attempts_df] DEFAULT 0,
    [leaseToken] UNIQUEIDENTIFIER,
    [leaseUntil] DATETIME2,
    [nextAttemptAt] DATETIME2 NOT NULL CONSTRAINT [SharePointDelivery_nextAttemptAt_df] DEFAULT SYSUTCDATETIME(),
    [remoteItemId] NVARCHAR(200),
    [webUrl] NVARCHAR(2000),
    [lastError] VARCHAR(80),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [SharePointDelivery_createdAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [SharePointDelivery_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [SharePointDelivery_exportId_key] UNIQUE NONCLUSTERED ([exportId])
);

-- CreateTable
CREATE TABLE [dbo].[SharePointAttempt] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [deliveryId] UNIQUEIDENTIFIER NOT NULL,
    [attempt] INT NOT NULL,
    [state] VARCHAR(12) NOT NULL,
    [errorCode] VARCHAR(80),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [SharePointAttempt_createdAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [SharePointAttempt_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [SharePointAttempt_deliveryId_attempt_key] UNIQUE NONCLUSTERED ([deliveryId],[attempt])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Notice_plantId_state_validFrom_idx] ON [dbo].[Notice]([plantId], [state], [validFrom]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [ExportArtifact_plantId_createdAt_idx] ON [dbo].[ExportArtifact]([plantId], [createdAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [SharePointDelivery_state_nextAttemptAt_idx] ON [dbo].[SharePointDelivery]([state], [nextAttemptAt]);


ALTER TABLE dbo.Notice ADD CONSTRAINT Notice_Plant_FK FOREIGN KEY(plantId) REFERENCES dbo.Plant(id),
 CONSTRAINT Notice_Device_FK FOREIGN KEY(deviceId,plantId) REFERENCES dbo.Device(id,plantId),
 CONSTRAINT Notice_Creator_FK FOREIGN KEY(createdBy) REFERENCES dbo.[User](id),
 CONSTRAINT Notice_Updater_FK FOREIGN KEY(updatedBy) REFERENCES dbo.[User](id),
 CONSTRAINT Notice_Valid CHECK(version>=1 AND state IN ('DRAFT','PUBLISHED','ARCHIVED') AND priority IN ('INFO','WARNING','URGENT') AND (validUntil IS NULL OR validUntil>validFrom));
ALTER TABLE dbo.ExportArtifact ADD CONSTRAINT Export_Plant_FK FOREIGN KEY(plantId) REFERENCES dbo.Plant(id),
 CONSTRAINT Export_Actor_FK FOREIGN KEY(actorId) REFERENCES dbo.[User](id),
 CONSTRAINT Export_Valid CHECK(mode IN ('MATRIX','DETAIL') AND toDate>=fromDate AND DATEDIFF(day,fromDate,toDate)<=365 AND DATALENGTH(data)>0 AND DATALENGTH(data)<=4194304 AND sha256=LOWER(CONVERT(varchar(64),HASHBYTES('SHA2_256',data),2))),
 CONSTRAINT Export_Scope UNIQUE(id,plantId);
ALTER TABLE dbo.SharePointDelivery ADD CONSTRAINT SharePoint_Export_FK FOREIGN KEY(exportId,plantId) REFERENCES dbo.ExportArtifact(id,plantId),
 CONSTRAINT SharePoint_Actor_FK FOREIGN KEY(actorId) REFERENCES dbo.[User](id),
 CONSTRAINT SharePoint_State CHECK(state IN ('PENDING','PROCESSING','FAILED','DELIVERED','SUPPRESSED') AND attempts BETWEEN 0 AND 5 AND ((state='PROCESSING' AND leaseToken IS NOT NULL AND leaseUntil IS NOT NULL) OR (state<>'PROCESSING' AND leaseToken IS NULL AND leaseUntil IS NULL)) AND (state<>'DELIVERED' OR (remoteItemId IS NOT NULL AND webUrl IS NOT NULL)));
ALTER TABLE dbo.SharePointAttempt ADD CONSTRAINT SharePoint_Attempt_FK FOREIGN KEY(deliveryId) REFERENCES dbo.SharePointDelivery(id),
 CONSTRAINT SharePoint_Attempt_Valid CHECK(attempt BETWEEN 1 AND 5 AND state IN ('DELIVERED','FAILED'));

EXEC(N'CREATE TRIGGER dbo.TR_Notice_Guard ON dbo.Notice AFTER UPDATE, DELETE AS BEGIN SET NOCOUNT ON; IF EXISTS(SELECT 1 FROM deleted d LEFT JOIN inserted i ON i.id=d.id WHERE i.id IS NULL OR d.state=''ARCHIVED'' OR i.plantId<>d.plantId OR i.createdBy<>d.createdBy OR i.createdAt<>d.createdAt OR i.version<>d.version+1) THROW 51002,''NOTICE_HISTORY_IMMUTABLE'',1; END;');

EXEC(N'CREATE TRIGGER dbo.TR_ExportArtifact_Immutable ON dbo.ExportArtifact AFTER UPDATE, DELETE AS BEGIN SET NOCOUNT ON; IF EXISTS(SELECT 1 FROM deleted) THROW 51002,''HISTORICAL_RECORD_IMMUTABLE'',1; END;');

EXEC(N'CREATE TRIGGER dbo.TR_SharePointAttempt_Immutable ON dbo.SharePointAttempt AFTER UPDATE, DELETE AS BEGIN SET NOCOUNT ON; IF EXISTS(SELECT 1 FROM deleted) THROW 51002,''HISTORICAL_RECORD_IMMUTABLE'',1; END;');

EXEC(N'CREATE TRIGGER dbo.TR_SharePointDelivery_Guard ON dbo.SharePointDelivery AFTER UPDATE, DELETE AS BEGIN SET NOCOUNT ON; IF EXISTS(SELECT 1 FROM deleted d LEFT JOIN inserted i ON i.id=d.id WHERE i.id IS NULL OR i.exportId<>d.exportId OR i.plantId<>d.plantId OR i.actorId<>d.actorId OR i.driveId<>d.driveId OR i.folderId<>d.folderId OR i.createdAt<>d.createdAt OR d.state IN (''DELIVERED'',''SUPPRESSED'') OR i.attempts<d.attempts OR i.attempts>d.attempts+1 OR (i.attempts>d.attempts AND i.state<>''PROCESSING'')) THROW 51002,''SHAREPOINT_DELIVERY_IMMUTABLE'',1; END;');

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH

