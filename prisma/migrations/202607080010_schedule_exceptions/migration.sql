BEGIN TRY
BEGIN TRAN;
CREATE TABLE dbo.TaskScheduleException (
 id UNIQUEIDENTIFIER NOT NULL CONSTRAINT TaskScheduleException_pkey PRIMARY KEY,
 taskId UNIQUEIDENTIFIER NOT NULL,
 requestedDate DATE NOT NULL,
 targetDate DATE NOT NULL,
 postponed BIT NOT NULL,
 sourceOccurrenceId UNIQUEIDENTIFIER NULL,
 createdBy UNIQUEIDENTIFIER NOT NULL,
 createdAt DATETIME2 NOT NULL CONSTRAINT TaskScheduleException_createdAt_df DEFAULT SYSUTCDATETIME(),
 CONSTRAINT TaskScheduleException_taskId_requestedDate_key UNIQUE(taskId,requestedDate),
 CONSTRAINT TaskScheduleException_next_day CHECK (DATEDIFF(DAY,requestedDate,targetDate)=1),
 CONSTRAINT TaskScheduleException_source CHECK (postponed=1 OR sourceOccurrenceId IS NULL),
 CONSTRAINT TaskScheduleException_taskId_fkey FOREIGN KEY(taskId) REFERENCES dbo.Task(id) ON DELETE NO ACTION ON UPDATE NO ACTION,
 CONSTRAINT TaskScheduleException_createdBy_fkey FOREIGN KEY(createdBy) REFERENCES dbo.[User](id) ON DELETE NO ACTION ON UPDATE NO ACTION,
 CONSTRAINT TaskScheduleException_sourceOccurrenceId_fkey FOREIGN KEY(sourceOccurrenceId) REFERENCES dbo.TaskOccurrence(id) ON DELETE NO ACTION ON UPDATE NO ACTION
);
CREATE INDEX TaskScheduleException_taskId_targetDate_idx ON dbo.TaskScheduleException(taskId,targetDate);
CREATE INDEX TaskScheduleException_sourceOccurrenceId_idx ON dbo.TaskScheduleException(sourceOccurrenceId);
CREATE UNIQUE INDEX TaskScheduleException_source_unique ON dbo.TaskScheduleException(sourceOccurrenceId) WHERE sourceOccurrenceId IS NOT NULL;
EXEC(N'CREATE TRIGGER dbo.TR_ScheduleException_Immutable ON dbo.TaskScheduleException INSTEAD OF UPDATE, DELETE AS BEGIN THROW 51030, ''Planning exceptions are append-only'', 1; END');
EXEC(N'CREATE TRIGGER dbo.TR_ScheduleException_Source ON dbo.TaskScheduleException AFTER INSERT AS
BEGIN
 IF EXISTS (SELECT 1 FROM inserted i LEFT JOIN dbo.TaskOccurrence o ON o.id=i.sourceOccurrenceId
 LEFT JOIN dbo.DailyGroupExecution e WITH(UPDLOCK,HOLDLOCK) ON e.id=o.executionId
 WHERE i.sourceOccurrenceId IS NOT NULL AND (o.taskId<>i.taskId OR o.businessDate<>i.requestedDate OR e.state<>N''DRAFT'' OR EXISTS (SELECT 1 FROM dbo.InspectionResult r WHERE r.occurrenceId=o.id)))
 THROW 51031, ''Only an unfilled draft occurrence can be postponed'', 1;
 IF EXISTS (SELECT 1 FROM inserted i JOIN dbo.TaskOccurrence o ON o.taskId=i.taskId AND o.businessDate=i.requestedDate
 WHERE i.postponed=1 AND (i.sourceOccurrenceId IS NULL OR i.sourceOccurrenceId<>o.id))
 THROW 51031, ''Existing occurrence must be linked by the deferral'', 1;
END');
EXEC(N'CREATE TRIGGER dbo.TR_Result_NoDeferred ON dbo.InspectionResult AFTER INSERT, UPDATE AS
BEGIN
 IF EXISTS (SELECT 1 FROM inserted i JOIN dbo.TaskScheduleException s ON s.sourceOccurrenceId=i.occurrenceId)
 THROW 51032, ''A postponed occurrence cannot receive a result'', 1;
END');
EXEC(N'ALTER TRIGGER dbo.TR_Execution_Workflow ON dbo.DailyGroupExecution AFTER INSERT, UPDATE AS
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
   EXISTS (SELECT 1 FROM dbo.TaskOccurrence o LEFT JOIN dbo.InspectionResult r ON r.occurrenceId=o.id WHERE o.executionId=i.id AND o.required=1 AND r.outcome IS NULL AND NOT EXISTS (SELECT 1 FROM dbo.TaskScheduleException s WHERE s.sourceOccurrenceId=o.id)) OR
   EXISTS (SELECT 1 FROM dbo.TaskOccurrence o JOIN dbo.TaskVersion v ON v.id=o.taskVersionId JOIN dbo.InspectionResult r ON r.occurrenceId=o.id WHERE o.executionId=i.id AND r.outcome IS NOT NULL AND (
     (r.outcome=N''INFO'' AND (r.numericValue IS NOT NULL OR r.readingId IS NOT NULL)) OR
     (r.outcome<>N''INFO'' AND ((v.valueKind=N''NONE'' AND (r.numericValue IS NOT NULL OR r.readingId IS NOT NULL)) OR
      (v.valueKind=N''NUMBER'' AND (r.numericValue IS NULL OR r.readingId IS NOT NULL OR r.numericValue<>ROUND(r.numericValue,v.scale))) OR
      (v.valueKind=N''HOURS'' AND (r.readingId IS NULL OR r.numericValue IS NOT NULL))))))))
 THROW 51016, ''Execution results are incomplete or inconsistent'', 1;
END');
COMMIT TRAN;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK TRAN;
 THROW;
END CATCH;
