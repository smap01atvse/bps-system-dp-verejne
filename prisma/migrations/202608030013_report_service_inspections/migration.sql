SET XACT_ABORT ON;
BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[ReportReview] (
    [assessmentsJson] NVARCHAR(max) NOT NULL,
    [id] UNIQUEIDENTIFIER NOT NULL,
    [inspectionId] UNIQUEIDENTIFIER NOT NULL,
    [revision] INT NOT NULL,
    [state] NVARCHAR(12) NOT NULL,
    [comment] NVARCHAR(4000) NOT NULL,
    [actorId] UNIQUEIDENTIFIER NOT NULL,
    [requestHash] CHAR(64) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [ReportReview_createdAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [ReportReview_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [ReportReview_inspectionId_revision_key] UNIQUE NONCLUSTERED ([inspectionId],[revision])
);

-- CreateTable
CREATE TABLE [dbo].[NotificationDelivery] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [eventId] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [recipientId] UNIQUEIDENTIFIER NOT NULL,
    [kind] NVARCHAR(32) NOT NULL,
    [state] NVARCHAR(16) NOT NULL CONSTRAINT [NotificationDelivery_state_df] DEFAULT 'PENDING',
    [attempts] INT NOT NULL CONSTRAINT [NotificationDelivery_attempts_df] DEFAULT 0,
    [nextAttemptAt] DATETIME2 NOT NULL CONSTRAINT [NotificationDelivery_nextAttemptAt_df] DEFAULT SYSUTCDATETIME(),
    [leaseUntil] DATETIME2,
    [leaseToken] UNIQUEIDENTIFIER,
    [lastError] NVARCHAR(80),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [NotificationDelivery_createdAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [NotificationDelivery_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [NotificationDelivery_eventId_recipientId_key] UNIQUE NONCLUSTERED ([eventId],[recipientId])
);

-- CreateTable
CREATE TABLE [dbo].[NotificationAttempt] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [deliveryId] UNIQUEIDENTIFIER NOT NULL,
    [attempt] INT NOT NULL,
    [state] NVARCHAR(16) NOT NULL,
    [errorCode] NVARCHAR(80),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [NotificationAttempt_createdAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [NotificationAttempt_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[ConfirmedFault] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [inspectionId] UNIQUEIDENTIFIER NOT NULL,
    [occurrenceId] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [taskGroupId] UNIQUEIDENTIFIER NOT NULL,
    [reviewId] UNIQUEIDENTIFIER NOT NULL,
    [severity] NVARCHAR(8) NOT NULL,
    [serviceMode] NVARCHAR(8) NOT NULL,
    [note] NVARCHAR(1000) NOT NULL,
    [state] NVARCHAR(12) NOT NULL CONSTRAINT [ConfirmedFault_state_df] DEFAULT 'OPEN',
    [version] INT NOT NULL CONSTRAINT [ConfirmedFault_version_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [ConfirmedFault_createdAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [ConfirmedFault_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [ConfirmedFault_occurrenceId_key] UNIQUE NONCLUSTERED ([occurrenceId])
);

-- CreateTable
CREATE TABLE [dbo].[ServiceInspection] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [actorId] UNIQUEIDENTIFIER NOT NULL,
    [actorName] NVARCHAR(160) NOT NULL,
    [requestHash] CHAR(64) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [ServiceInspection_createdAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [ServiceInspection_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[ServiceInspectionItem] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [serviceInspectionId] UNIQUEIDENTIFIER NOT NULL,
    [faultId] UNIQUEIDENTIFIER NOT NULL,
    [reviewId] UNIQUEIDENTIFIER NOT NULL,
    [faultVersion] INT NOT NULL,
    [severity] NVARCHAR(8) NOT NULL,
    [serviceMode] NVARCHAR(8) NOT NULL,
    [reviewNote] NVARCHAR(1000) NOT NULL,
    [repaired] BIT NOT NULL,
    [note] NVARCHAR(1000) NOT NULL,
    CONSTRAINT [ServiceInspectionItem_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [ServiceInspectionItem_serviceInspectionId_faultId_key] UNIQUE NONCLUSTERED ([serviceInspectionId],[faultId])
);

-- CreateTable
CREATE TABLE [dbo].[NotificationEvent] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [kind] NVARCHAR(32) NOT NULL,
    [reviewId] UNIQUEIDENTIFIER,
    [serviceInspectionId] UNIQUEIDENTIFIER,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [NotificationEvent_createdAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [NotificationEvent_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [NotificationDelivery_state_nextAttemptAt_idx] ON [dbo].[NotificationDelivery]([state], [nextAttemptAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [NotificationAttempt_deliveryId_createdAt_idx] ON [dbo].[NotificationAttempt]([deliveryId], [createdAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [ConfirmedFault_plantId_state_idx] ON [dbo].[ConfirmedFault]([plantId], [state]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [ServiceInspection_plantId_createdAt_idx] ON [dbo].[ServiceInspection]([plantId], [createdAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [ServiceInspectionItem_faultId_idx] ON [dbo].[ServiceInspectionItem]([faultId]);

ALTER TABLE dbo.[ReportReview] ADD CONSTRAINT [ReportReview_inspectionId_fk] FOREIGN KEY ([inspectionId]) REFERENCES dbo.[Inspection](id);
ALTER TABLE dbo.[ReportReview] ADD CONSTRAINT [ReportReview_actorId_fk] FOREIGN KEY ([actorId]) REFERENCES dbo.[User](id);
ALTER TABLE dbo.[NotificationDelivery] ADD CONSTRAINT [NotificationDelivery_eventId_fk] FOREIGN KEY ([eventId]) REFERENCES dbo.[NotificationEvent](id);
ALTER TABLE dbo.[NotificationDelivery] ADD CONSTRAINT [NotificationDelivery_plantId_fk] FOREIGN KEY ([plantId]) REFERENCES dbo.[Plant](id);
ALTER TABLE dbo.[NotificationDelivery] ADD CONSTRAINT [NotificationDelivery_recipientId_fk] FOREIGN KEY ([recipientId]) REFERENCES dbo.[User](id);
ALTER TABLE dbo.[ReportReview] ADD CONSTRAINT [ReportReview_valid] CHECK (revision>0 AND ISJSON(assessmentsJson)=1 AND state IN (N'REVIEWED',N'ARCHIVED'));
ALTER TABLE dbo.[NotificationDelivery] ADD CONSTRAINT [NotificationDelivery_valid] CHECK (state IN (N'PENDING',N'PROCESSING',N'FAILED',N'ACCEPTED',N'SUPPRESSED') AND attempts BETWEEN 0 AND 5);
EXEC(N'CREATE TRIGGER dbo.ReportReview_immutable ON dbo.[ReportReview] INSTEAD OF UPDATE,DELETE AS BEGIN THROW 51002,''ReportReview is immutable'',1; END');
EXEC(N'CREATE TRIGGER dbo.NotificationDelivery_identity ON dbo.NotificationDelivery AFTER UPDATE AS BEGIN
 IF UPDATE(eventId) OR UPDATE(plantId) OR UPDATE(recipientId) OR UPDATE(kind) OR UPDATE(createdAt)
 THROW 51002,''Notification identity is immutable'',1; END');
ALTER TABLE dbo.ConfirmedFault ADD CONSTRAINT CF_state CHECK(state IN ('OPEN','CLOSED','CANCELLED')),
 CONSTRAINT CF_severity CHECK(severity IN ('MINOR','MAJOR')),
 CONSTRAINT CF_mode CHECK(serviceMode IN ('INTERNAL','EXTERNAL')),
 CONSTRAINT CF_version CHECK(version>0),
 CONSTRAINT CF_report FOREIGN KEY(inspectionId) REFERENCES dbo.Inspection(id),
 CONSTRAINT CF_occurrence FOREIGN KEY(occurrenceId) REFERENCES dbo.TaskOccurrence(id),
 CONSTRAINT CF_review FOREIGN KEY(reviewId) REFERENCES dbo.ReportReview(id),
 CONSTRAINT CF_plant FOREIGN KEY(plantId) REFERENCES dbo.Plant(id),
 CONSTRAINT CF_group FOREIGN KEY(taskGroupId) REFERENCES dbo.TaskGroup(id);
ALTER TABLE dbo.ServiceInspection ADD CONSTRAINT SI_plant FOREIGN KEY(plantId) REFERENCES dbo.Plant(id),
 CONSTRAINT SI_actor FOREIGN KEY(actorId) REFERENCES dbo.[User](id);
ALTER TABLE dbo.ServiceInspectionItem ADD CONSTRAINT SII_header FOREIGN KEY(serviceInspectionId) REFERENCES dbo.ServiceInspection(id),
 CONSTRAINT SII_fault FOREIGN KEY(faultId) REFERENCES dbo.ConfirmedFault(id),
 CONSTRAINT SII_review FOREIGN KEY(reviewId) REFERENCES dbo.ReportReview(id),
 CONSTRAINT SII_version CHECK(faultVersion>0),
 CONSTRAINT SII_mode CHECK(serviceMode IN ('INTERNAL','EXTERNAL')),
 CONSTRAINT SII_severity CHECK(severity IN ('MINOR','MAJOR'));
EXEC(N'CREATE TRIGGER dbo.ConfirmedFault_context ON dbo.ConfirmedFault AFTER INSERT,UPDATE AS BEGIN
 SET NOCOUNT ON;
 IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.TaskOccurrence o ON o.id=i.occurrenceId JOIN dbo.DailyGroupExecution e ON e.id=o.executionId JOIN dbo.ReportReview r ON r.id=i.reviewId WHERE e.inspectionId IS NULL OR e.inspectionId<>i.inspectionId OR o.plantId<>i.plantId OR o.taskGroupId<>i.taskGroupId OR r.inspectionId<>i.inspectionId OR r.state<>N''REVIEWED'')
 THROW 51002,''Confirmed fault context mismatch'',1;
 IF EXISTS(SELECT 1 FROM inserted i JOIN deleted d ON d.id=i.id WHERE i.occurrenceId<>d.occurrenceId OR i.inspectionId<>d.inspectionId OR i.plantId<>d.plantId OR i.taskGroupId<>d.taskGroupId OR i.createdAt<>d.createdAt OR i.version<>d.version+1 OR d.state=N''CLOSED'')
 THROW 51002,''Confirmed fault identity or version is immutable'',1;
 IF EXISTS(SELECT 1 FROM inserted i JOIN deleted d ON d.id=i.id WHERE i.state=N''CLOSED'' AND NOT EXISTS(SELECT 1 FROM dbo.ServiceInspectionItem x WHERE x.faultId=i.id AND x.faultVersion=d.version AND x.repaired=1))
 THROW 51002,''Closing a fault requires service evidence'',1;
 END');
EXEC(N'CREATE TRIGGER dbo.ConfirmedFault_no_delete ON dbo.ConfirmedFault INSTEAD OF DELETE AS BEGIN THROW 51002,''Confirmed fault history cannot be deleted'',1; END');
EXEC(N'CREATE TRIGGER dbo.ServiceInspection_immutable ON dbo.ServiceInspection INSTEAD OF UPDATE,DELETE AS BEGIN THROW 51002,''Service inspection is immutable'',1; END');
EXEC(N'CREATE TRIGGER dbo.ServiceInspectionItem_immutable ON dbo.ServiceInspectionItem INSTEAD OF UPDATE,DELETE AS BEGIN THROW 51002,''Service inspection item is immutable'',1; END');
EXEC(N'CREATE TRIGGER dbo.ServiceInspectionItem_context ON dbo.ServiceInspectionItem AFTER INSERT AS BEGIN
 SET NOCOUNT ON;
 IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.ServiceInspection s ON s.id=i.serviceInspectionId JOIN dbo.ConfirmedFault f ON f.id=i.faultId WHERE s.plantId<>f.plantId OR i.reviewId<>f.reviewId OR i.faultVersion<>f.version OR i.severity<>f.severity OR i.serviceMode<>f.serviceMode OR i.reviewNote<>f.note OR f.state<>N''OPEN'')
 THROW 51002,''Service inspection snapshot mismatch'',1;
 END');

ALTER TABLE dbo.NotificationEvent ADD CONSTRAINT NE_plant FOREIGN KEY(plantId) REFERENCES dbo.Plant(id),
 CONSTRAINT NE_review FOREIGN KEY(reviewId) REFERENCES dbo.ReportReview(id),
 CONSTRAINT NE_service FOREIGN KEY(serviceInspectionId) REFERENCES dbo.ServiceInspection(id),
 CONSTRAINT NE_source CHECK ((reviewId IS NOT NULL AND serviceInspectionId IS NULL AND kind=N'MAJOR_FAULT') OR (reviewId IS NULL AND serviceInspectionId IS NOT NULL AND kind=N'REPAIR_RECORDED'));
ALTER TABLE dbo.NotificationAttempt ADD CONSTRAINT NA_delivery FOREIGN KEY(deliveryId) REFERENCES dbo.NotificationDelivery(id);
EXEC(N'CREATE TRIGGER dbo.NotificationDelivery_context ON dbo.NotificationDelivery AFTER INSERT AS BEGIN
 IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.NotificationEvent e ON i.eventId=e.id WHERE i.plantId<>e.plantId OR i.kind<>e.kind)
 THROW 51002,''Notification context does not match event'',1; END');
EXEC(N'CREATE TRIGGER dbo.NotificationEvent_immutable ON dbo.NotificationEvent INSTEAD OF UPDATE,DELETE AS BEGIN THROW 51002,''Notification event is immutable'',1; END');
EXEC(N'CREATE TRIGGER dbo.NotificationAttempt_immutable ON dbo.NotificationAttempt INSTEAD OF UPDATE,DELETE AS BEGIN THROW 51002,''Notification attempt is immutable'',1; END');
EXEC(N'CREATE TRIGGER dbo.NotificationEvent_context ON dbo.NotificationEvent AFTER INSERT AS BEGIN
 IF EXISTS(SELECT 1 FROM inserted i LEFT JOIN dbo.ReportReview r ON r.id=i.reviewId LEFT JOIN dbo.Inspection p ON p.id=r.inspectionId LEFT JOIN dbo.ServiceInspection s ON s.id=i.serviceInspectionId WHERE (i.reviewId IS NOT NULL AND (p.plantId<>i.plantId OR r.state<>N''REVIEWED'')) OR (i.serviceInspectionId IS NOT NULL AND s.plantId<>i.plantId))
 THROW 51002,''Notification source mismatch'',1; END');
COMMIT TRAN;
END TRY
BEGIN CATCH
IF @@TRANCOUNT>0 ROLLBACK TRAN;
THROW;
END CATCH
