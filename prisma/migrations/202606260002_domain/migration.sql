BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[User] ADD [displayName] NVARCHAR(160) NOT NULL CONSTRAINT [User_displayName_df] DEFAULT '';

-- AlterTable
ALTER TABLE [dbo].[AuditEvent] ADD [afterJson] NVARCHAR(max),
[beforeJson] NVARCHAR(max),
[plantId] UNIQUEIDENTIFIER,
[reason] NVARCHAR(1000),
[requestId] UNIQUEIDENTIFIER;

-- CreateTable
CREATE TABLE [dbo].[Plant] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [code] NVARCHAR(32) NOT NULL,
    [name] NVARCHAR(160) NOT NULL,
    [timeZone] NVARCHAR(80) NOT NULL,
    [active] BIT NOT NULL CONSTRAINT [Plant_active_df] DEFAULT 1,
    [version] INT NOT NULL CONSTRAINT [Plant_version_df] DEFAULT 1,
    CONSTRAINT [Plant_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Plant_code_key] UNIQUE NONCLUSTERED ([code])
);

-- CreateTable
CREATE TABLE [dbo].[UserPlant] (
    [userId] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [active] BIT NOT NULL CONSTRAINT [UserPlant_active_df] DEFAULT 1,
    CONSTRAINT [UserPlant_pkey] PRIMARY KEY CLUSTERED ([userId],[plantId])
);

-- CreateTable
CREATE TABLE [dbo].[Location] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [code] NVARCHAR(32) NOT NULL,
    [name] NVARCHAR(160) NOT NULL,
    [active] BIT NOT NULL CONSTRAINT [Location_active_df] DEFAULT 1,
    [version] INT NOT NULL CONSTRAINT [Location_version_df] DEFAULT 1,
    CONSTRAINT [Location_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Location_plantId_code_key] UNIQUE NONCLUSTERED ([plantId],[code]),
    CONSTRAINT [Location_id_plantId_key] UNIQUE NONCLUSTERED ([id],[plantId])
);

-- CreateTable
CREATE TABLE [dbo].[Device] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [locationId] UNIQUEIDENTIFIER,
    [code] NVARCHAR(32) NOT NULL,
    [name] NVARCHAR(160) NOT NULL,
    [qrIdentifier] UNIQUEIDENTIFIER NOT NULL,
    [active] BIT NOT NULL CONSTRAINT [Device_active_df] DEFAULT 1,
    [version] INT NOT NULL CONSTRAINT [Device_version_df] DEFAULT 1,
    CONSTRAINT [Device_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Device_qrIdentifier_key] UNIQUE NONCLUSTERED ([qrIdentifier]),
    CONSTRAINT [Device_plantId_code_key] UNIQUE NONCLUSTERED ([plantId],[code]),
    CONSTRAINT [Device_id_plantId_key] UNIQUE NONCLUSTERED ([id],[plantId])
);

-- CreateTable
CREATE TABLE [dbo].[TaskGroup] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [code] NVARCHAR(32) NOT NULL,
    [name] NVARCHAR(160) NOT NULL,
    [active] BIT NOT NULL CONSTRAINT [TaskGroup_active_df] DEFAULT 1,
    [version] INT NOT NULL CONSTRAINT [TaskGroup_version_df] DEFAULT 1,
    CONSTRAINT [TaskGroup_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [TaskGroup_plantId_code_key] UNIQUE NONCLUSTERED ([plantId],[code]),
    CONSTRAINT [TaskGroup_id_plantId_key] UNIQUE NONCLUSTERED ([id],[plantId])
);

-- CreateTable
CREATE TABLE [dbo].[TaskGroupAssignment] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [taskGroupId] UNIQUEIDENTIFIER NOT NULL,
    [performerId] UNIQUEIDENTIFIER NOT NULL,
    [validFromDate] DATE NOT NULL,
    [validToDate] DATE,
    [createdBy] UNIQUEIDENTIFIER NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [TaskGroupAssignment_createdAt_df] DEFAULT SYSUTCDATETIME(),
    [version] INT NOT NULL CONSTRAINT [TaskGroupAssignment_version_df] DEFAULT 1,
    CONSTRAINT [TaskGroupAssignment_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [TaskGroupAssignment_id_plantId_taskGroupId_performerId_key] UNIQUE NONCLUSTERED ([id],[plantId],[taskGroupId],[performerId])
);

-- CreateTable
CREATE TABLE [dbo].[Task] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [taskGroupId] UNIQUEIDENTIFIER NOT NULL,
    [deviceId] UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT [Task_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Task_id_plantId_taskGroupId_deviceId_key] UNIQUE NONCLUSTERED ([id],[plantId],[taskGroupId],[deviceId])
);

-- CreateTable
CREATE TABLE [dbo].[TaskVersion] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [taskId] UNIQUEIDENTIFIER NOT NULL,
    [revision] INT NOT NULL,
    [effectiveFromDate] DATE NOT NULL,
    [enabled] BIT NOT NULL CONSTRAINT [TaskVersion_enabled_df] DEFAULT 1,
    [name] NVARCHAR(160) NOT NULL,
    [instructions] NVARCHAR(4000) NOT NULL,
    [required] BIT NOT NULL,
    [valueKind] NVARCHAR(20) NOT NULL,
    [unit] NVARCHAR(20),
    [scale] INT,
    [scheduleKind] NVARCHAR(16) NOT NULL,
    [intervalUnit] NVARCHAR(8),
    [intervalCount] INT,
    [anchorDate] DATE NOT NULL,
    CONSTRAINT [TaskVersion_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [TaskVersion_taskId_revision_key] UNIQUE NONCLUSTERED ([taskId],[revision]),
    CONSTRAINT [TaskVersion_taskId_effectiveFromDate_key] UNIQUE NONCLUSTERED ([taskId],[effectiveFromDate]),
    CONSTRAINT [TaskVersion_id_taskId_key] UNIQUE NONCLUSTERED ([id],[taskId])
);

-- CreateTable
CREATE TABLE [dbo].[Inspection] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [businessDate] DATE NOT NULL,
    [performerId] UNIQUEIDENTIFIER NOT NULL,
    [submittedAt] DATETIME2 NOT NULL CONSTRAINT [Inspection_submittedAt_df] DEFAULT SYSUTCDATETIME(),
    [submissionKey] UNIQUEIDENTIFIER NOT NULL,
    [requestHash] CHAR(64) NOT NULL,
    CONSTRAINT [Inspection_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Inspection_performerId_submissionKey_key] UNIQUE NONCLUSTERED ([performerId],[submissionKey]),
    CONSTRAINT [Inspection_id_plantId_performerId_businessDate_key] UNIQUE NONCLUSTERED ([id],[plantId],[performerId],[businessDate])
);

-- CreateTable
CREATE TABLE [dbo].[DailyGroupExecution] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [taskGroupId] UNIQUEIDENTIFIER NOT NULL,
    [businessDate] DATE NOT NULL,
    [assignmentId] UNIQUEIDENTIFIER NOT NULL,
    [performerId] UNIQUEIDENTIFIER NOT NULL,
    [state] NVARCHAR(12) NOT NULL CONSTRAINT [DailyGroupExecution_state_df] DEFAULT 'DRAFT',
    [version] INT NOT NULL CONSTRAINT [DailyGroupExecution_version_df] DEFAULT 1,
    [startedAt] DATETIME2 NOT NULL CONSTRAINT [DailyGroupExecution_startedAt_df] DEFAULT SYSUTCDATETIME(),
    [readyAt] DATETIME2,
    [inspectionId] UNIQUEIDENTIFIER,
    [groupName] NVARCHAR(160) NOT NULL,
    CONSTRAINT [DailyGroupExecution_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [DailyGroupExecution_taskGroupId_businessDate_key] UNIQUE NONCLUSTERED ([taskGroupId],[businessDate]),
    CONSTRAINT [DailyGroupExecution_id_plantId_taskGroupId_businessDate_key] UNIQUE NONCLUSTERED ([id],[plantId],[taskGroupId],[businessDate])
);

-- CreateTable
CREATE TABLE [dbo].[TaskOccurrence] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [executionId] UNIQUEIDENTIFIER NOT NULL,
    [plantId] UNIQUEIDENTIFIER NOT NULL,
    [taskGroupId] UNIQUEIDENTIFIER NOT NULL,
    [businessDate] DATE NOT NULL,
    [taskId] UNIQUEIDENTIFIER NOT NULL,
    [taskVersionId] UNIQUEIDENTIFIER NOT NULL,
    [deviceId] UNIQUEIDENTIFIER NOT NULL,
    [required] BIT NOT NULL,
    [deviceName] NVARCHAR(160) NOT NULL,
    CONSTRAINT [TaskOccurrence_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [TaskOccurrence_taskId_businessDate_key] UNIQUE NONCLUSTERED ([taskId],[businessDate]),
    CONSTRAINT [TaskOccurrence_id_deviceId_key] UNIQUE NONCLUSTERED ([id],[deviceId])
);

-- CreateTable
CREATE TABLE [dbo].[DeviceReading] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [deviceId] UNIQUEIDENTIFIER NOT NULL,
    [valueHours] DECIMAL(12,1) NOT NULL,
    [observedAt] DATETIME2 NOT NULL,
    [recordedAt] DATETIME2 NOT NULL CONSTRAINT [DeviceReading_recordedAt_df] DEFAULT SYSUTCDATETIME(),
    [recordedBy] UNIQUEIDENTIFIER NOT NULL,
    [source] NVARCHAR(16) NOT NULL CONSTRAINT [DeviceReading_source_df] DEFAULT 'MANUAL',
    [replacesReadingId] UNIQUEIDENTIFIER,
    [reason] NVARCHAR(1000),
    [operationId] UNIQUEIDENTIFIER NOT NULL,
    [requestHash] CHAR(64) NOT NULL,
    CONSTRAINT [DeviceReading_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [DeviceReading_id_deviceId_key] UNIQUE NONCLUSTERED ([id],[deviceId]),
    CONSTRAINT [DeviceReading_recordedBy_operationId_key] UNIQUE NONCLUSTERED ([recordedBy],[operationId])
);

-- CreateTable
CREATE TABLE [dbo].[InspectionResult] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [occurrenceId] UNIQUEIDENTIFIER NOT NULL,
    [deviceId] UNIQUEIDENTIFIER NOT NULL,
    [outcome] NVARCHAR(8),
    [comment] NVARCHAR(4000),
    [numericValue] DECIMAL(18,6),
    [readingId] UNIQUEIDENTIFIER,
    [observedAt] DATETIME2,
    [receivedAt] DATETIME2 NOT NULL CONSTRAINT [InspectionResult_receivedAt_df] DEFAULT SYSUTCDATETIME(),
    [version] INT NOT NULL CONSTRAINT [InspectionResult_version_df] DEFAULT 1,
    CONSTRAINT [InspectionResult_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [InspectionResult_occurrenceId_key] UNIQUE NONCLUSTERED ([occurrenceId]),
    CONSTRAINT [InspectionResult_occurrenceId_deviceId_key] UNIQUE NONCLUSTERED ([occurrenceId],[deviceId])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [UserPlant_plantId_active_idx] ON [dbo].[UserPlant]([plantId], [active]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [TaskGroupAssignment_taskGroupId_validFromDate_validToDate_idx] ON [dbo].[TaskGroupAssignment]([taskGroupId], [validFromDate], [validToDate]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Inspection_plantId_businessDate_idx] ON [dbo].[Inspection]([plantId], [businessDate]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [DeviceReading_deviceId_observedAt_idx] ON [dbo].[DeviceReading]([deviceId], [observedAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [AuditEvent_plantId_occurredAt_idx] ON [dbo].[AuditEvent]([plantId], [occurredAt]);

-- AddForeignKey
ALTER TABLE [dbo].[AuditEvent] ADD CONSTRAINT [AuditEvent_plantId_fkey] FOREIGN KEY ([plantId]) REFERENCES [dbo].[Plant]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[UserPlant] ADD CONSTRAINT [UserPlant_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[UserPlant] ADD CONSTRAINT [UserPlant_plantId_fkey] FOREIGN KEY ([plantId]) REFERENCES [dbo].[Plant]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Location] ADD CONSTRAINT [Location_plantId_fkey] FOREIGN KEY ([plantId]) REFERENCES [dbo].[Plant]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Device] ADD CONSTRAINT [Device_plantId_fkey] FOREIGN KEY ([plantId]) REFERENCES [dbo].[Plant]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Device] ADD CONSTRAINT [Device_locationId_plantId_fkey] FOREIGN KEY ([locationId], [plantId]) REFERENCES [dbo].[Location]([id],[plantId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TaskGroup] ADD CONSTRAINT [TaskGroup_plantId_fkey] FOREIGN KEY ([plantId]) REFERENCES [dbo].[Plant]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TaskGroupAssignment] ADD CONSTRAINT [TaskGroupAssignment_taskGroupId_plantId_fkey] FOREIGN KEY ([taskGroupId], [plantId]) REFERENCES [dbo].[TaskGroup]([id],[plantId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TaskGroupAssignment] ADD CONSTRAINT [TaskGroupAssignment_performerId_fkey] FOREIGN KEY ([performerId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TaskGroupAssignment] ADD CONSTRAINT [TaskGroupAssignment_createdBy_fkey] FOREIGN KEY ([createdBy]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Task] ADD CONSTRAINT [Task_taskGroupId_plantId_fkey] FOREIGN KEY ([taskGroupId], [plantId]) REFERENCES [dbo].[TaskGroup]([id],[plantId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Task] ADD CONSTRAINT [Task_deviceId_plantId_fkey] FOREIGN KEY ([deviceId], [plantId]) REFERENCES [dbo].[Device]([id],[plantId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TaskVersion] ADD CONSTRAINT [TaskVersion_taskId_fkey] FOREIGN KEY ([taskId]) REFERENCES [dbo].[Task]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Inspection] ADD CONSTRAINT [Inspection_plantId_fkey] FOREIGN KEY ([plantId]) REFERENCES [dbo].[Plant]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Inspection] ADD CONSTRAINT [Inspection_performerId_fkey] FOREIGN KEY ([performerId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DailyGroupExecution] ADD CONSTRAINT [DailyGroupExecution_assignmentId_plantId_taskGroupId_performerId_fkey] FOREIGN KEY ([assignmentId], [plantId], [taskGroupId], [performerId]) REFERENCES [dbo].[TaskGroupAssignment]([id],[plantId],[taskGroupId],[performerId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DailyGroupExecution] ADD CONSTRAINT [DailyGroupExecution_inspectionId_plantId_performerId_businessDate_fkey] FOREIGN KEY ([inspectionId], [plantId], [performerId], [businessDate]) REFERENCES [dbo].[Inspection]([id],[plantId],[performerId],[businessDate]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TaskOccurrence] ADD CONSTRAINT [TaskOccurrence_executionId_plantId_taskGroupId_businessDate_fkey] FOREIGN KEY ([executionId], [plantId], [taskGroupId], [businessDate]) REFERENCES [dbo].[DailyGroupExecution]([id],[plantId],[taskGroupId],[businessDate]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TaskOccurrence] ADD CONSTRAINT [TaskOccurrence_taskId_plantId_taskGroupId_deviceId_fkey] FOREIGN KEY ([taskId], [plantId], [taskGroupId], [deviceId]) REFERENCES [dbo].[Task]([id],[plantId],[taskGroupId],[deviceId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TaskOccurrence] ADD CONSTRAINT [TaskOccurrence_taskVersionId_taskId_fkey] FOREIGN KEY ([taskVersionId], [taskId]) REFERENCES [dbo].[TaskVersion]([id],[taskId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DeviceReading] ADD CONSTRAINT [DeviceReading_deviceId_fkey] FOREIGN KEY ([deviceId]) REFERENCES [dbo].[Device]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DeviceReading] ADD CONSTRAINT [DeviceReading_recordedBy_fkey] FOREIGN KEY ([recordedBy]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DeviceReading] ADD CONSTRAINT [DeviceReading_replacesReadingId_deviceId_fkey] FOREIGN KEY ([replacesReadingId], [deviceId]) REFERENCES [dbo].[DeviceReading]([id],[deviceId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[InspectionResult] ADD CONSTRAINT [InspectionResult_occurrenceId_deviceId_fkey] FOREIGN KEY ([occurrenceId], [deviceId]) REFERENCES [dbo].[TaskOccurrence]([id],[deviceId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[InspectionResult] ADD CONSTRAINT [InspectionResult_readingId_deviceId_fkey] FOREIGN KEY ([readingId], [deviceId]) REFERENCES [dbo].[DeviceReading]([id],[deviceId]) ON DELETE NO ACTION ON UPDATE NO ACTION;


-- Provider-specific integrity: nullable UNIQUE uses filtered indexes on SQL Server.
CREATE UNIQUE INDEX [Reading_one_correction] ON [dbo].[DeviceReading]([replacesReadingId]) WHERE [replacesReadingId] IS NOT NULL;
CREATE UNIQUE INDEX [Result_one_reading] ON [dbo].[InspectionResult]([readingId]) WHERE [readingId] IS NOT NULL;
ALTER TABLE [dbo].[TaskGroupAssignment] ADD CONSTRAINT [Assignment_dates] CHECK ([validToDate] IS NULL OR [validToDate] > [validFromDate]);
ALTER TABLE [dbo].[DailyGroupExecution] ADD CONSTRAINT [Execution_state] CHECK (
 ([state] COLLATE Latin1_General_100_BIN2 = N'DRAFT' AND [readyAt] IS NULL AND [inspectionId] IS NULL) OR
 ([state] COLLATE Latin1_General_100_BIN2 = N'READY' AND [readyAt] IS NOT NULL AND [inspectionId] IS NULL) OR
 ([state] COLLATE Latin1_General_100_BIN2 = N'SUBMITTED' AND [readyAt] IS NOT NULL AND [inspectionId] IS NOT NULL));
ALTER TABLE [dbo].[DeviceReading] ADD CONSTRAINT [Reading_value] CHECK ([valueHours] >= 0 AND [source] COLLATE Latin1_General_100_BIN2 = N'MANUAL');
ALTER TABLE [dbo].[DeviceReading] ADD CONSTRAINT [Reading_correction_reason] CHECK ([replacesReadingId] IS NULL OR ([reason] IS NOT NULL AND LEN(LTRIM(RTRIM([reason]))) > 0 AND [replacesReadingId] <> [id]));
ALTER TABLE [dbo].[InspectionResult] ADD CONSTRAINT [Result_values] CHECK ([numericValue] IS NULL OR [readingId] IS NULL);
ALTER TABLE [dbo].[InspectionResult] ADD CONSTRAINT [Result_outcome] CHECK ([outcome] IS NULL OR [outcome] COLLATE Latin1_General_100_BIN2 IN (N'OK',N'MINOR',N'MAJOR',N'INFO'));
ALTER TABLE [dbo].[InspectionResult] ADD CONSTRAINT [Result_comment] CHECK ([outcome] IS NULL OR [outcome] = N'OK' OR ([comment] IS NOT NULL AND LEN(LTRIM(RTRIM(REPLACE(REPLACE(REPLACE([comment],CHAR(9),' '),CHAR(10),' '),CHAR(13),' ')))) > 0));
ALTER TABLE [dbo].[InspectionResult] ADD CONSTRAINT [Result_info] CHECK ([outcome] IS NULL OR [outcome] <> N'INFO' OR ([numericValue] IS NULL AND [readingId] IS NULL));
ALTER TABLE [dbo].[TaskVersion] ADD CONSTRAINT [Version_kind] CHECK ([valueKind] COLLATE Latin1_General_100_BIN2 IN (N'NONE',N'NUMBER',N'HOURS'));
ALTER TABLE [dbo].[TaskVersion] ADD CONSTRAINT [Version_schedule] CHECK (
 ([scheduleKind] COLLATE Latin1_General_100_BIN2 = N'ONCE' AND [intervalUnit] IS NULL AND [intervalCount] IS NULL) OR
 ([scheduleKind] COLLATE Latin1_General_100_BIN2 = N'RECURRING' AND [intervalUnit] IS NOT NULL AND [intervalUnit] COLLATE Latin1_General_100_BIN2 IN (N'DAY',N'WEEK',N'MONTH',N'YEAR') AND [intervalCount] IS NOT NULL AND [intervalCount]>0));
ALTER TABLE [dbo].[TaskVersion] ADD CONSTRAINT [Version_precision] CHECK ([revision]>0 AND ([scale] IS NULL OR [scale] BETWEEN 0 AND 6));
ALTER TABLE [dbo].[Plant] ADD CONSTRAINT [Plant_positive_version] CHECK ([version]>0);
ALTER TABLE [dbo].[Location] ADD CONSTRAINT [Location_positive_version] CHECK ([version]>0);
ALTER TABLE [dbo].[Device] ADD CONSTRAINT [Device_positive_version] CHECK ([version]>0);
ALTER TABLE [dbo].[TaskGroup] ADD CONSTRAINT [TaskGroup_positive_version] CHECK ([version]>0);
ALTER TABLE [dbo].[TaskGroupAssignment] ADD CONSTRAINT [TaskGroupAssignment_positive_version] CHECK ([version]>0);
ALTER TABLE [dbo].[DailyGroupExecution] ADD CONSTRAINT [DailyGroupExecution_positive_version] CHECK ([version]>0);
ALTER TABLE [dbo].[InspectionResult] ADD CONSTRAINT [InspectionResult_positive_version] CHECK ([version]>0);
EXEC(N'CREATE TRIGGER [dbo].[TaskVersion_immutable] ON [dbo].[TaskVersion] INSTEAD OF UPDATE, DELETE AS BEGIN THROW 51002, ''Historical records are immutable'', 1; END');
EXEC(N'CREATE TRIGGER [dbo].[DeviceReading_immutable] ON [dbo].[DeviceReading] INSTEAD OF UPDATE, DELETE AS BEGIN THROW 51002, ''Historical records are immutable'', 1; END');
EXEC(N'CREATE TRIGGER [dbo].[Inspection_immutable] ON [dbo].[Inspection] INSTEAD OF UPDATE, DELETE AS BEGIN THROW 51002, ''Historical records are immutable'', 1; END');

-- Frozen identity of a started execution, including on administrative connections.
EXEC(N'CREATE TRIGGER [dbo].[Execution_protect] ON [dbo].[DailyGroupExecution] AFTER UPDATE, DELETE AS
BEGIN
 IF EXISTS (SELECT 1 FROM deleted d LEFT JOIN inserted i ON i.id=d.id WHERE i.id IS NULL OR d.state=N''SUBMITTED'' OR i.performerId<>d.performerId OR i.assignmentId<>d.assignmentId OR i.taskGroupId<>d.taskGroupId OR i.plantId<>d.plantId OR i.businessDate<>d.businessDate OR i.startedAt<>d.startedAt OR i.groupName<>d.groupName)
 THROW 51003, ''Execution identity or submitted execution is immutable'', 1;
END');
EXEC(N'CREATE TRIGGER [dbo].[Result_protect] ON [dbo].[InspectionResult] AFTER INSERT, UPDATE, DELETE AS
BEGIN
 IF EXISTS (SELECT 1 FROM (SELECT occurrenceId FROM inserted UNION SELECT occurrenceId FROM deleted) x JOIN dbo.TaskOccurrence o ON o.id=x.occurrenceId JOIN dbo.DailyGroupExecution e WITH (UPDLOCK,HOLDLOCK) ON e.id=o.executionId WHERE e.state<>N''DRAFT'')
 THROW 51004, ''Only draft results may change'', 1;
END');
EXEC(N'CREATE TRIGGER [dbo].[Occurrence_protect] ON [dbo].[TaskOccurrence] INSTEAD OF UPDATE, DELETE AS BEGIN THROW 51005, ''Occurrence snapshots are immutable'', 1; END');

EXEC(N'CREATE TRIGGER [dbo].[Occurrence_insert_protect] ON [dbo].[TaskOccurrence] AFTER INSERT AS
BEGIN
 IF EXISTS (SELECT 1 FROM inserted i JOIN dbo.DailyGroupExecution e WITH (UPDLOCK,HOLDLOCK) ON e.id=i.executionId WHERE e.state<>N''DRAFT'')
 THROW 51006, ''Cannot append to completed execution'', 1;
END');
COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
