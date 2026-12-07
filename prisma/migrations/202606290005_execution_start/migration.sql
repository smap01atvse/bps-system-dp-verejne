BEGIN TRY
BEGIN TRAN;
-- Additional guards for atomically started occurrences. Scheduling itself is a service rule.
EXEC(N'CREATE TRIGGER dbo.TR_Execution_AssignmentDate ON dbo.DailyGroupExecution AFTER INSERT AS
BEGIN
 IF EXISTS (SELECT 1 FROM inserted i JOIN dbo.TaskGroupAssignment a ON a.id=i.assignmentId
 WHERE i.businessDate<a.validFromDate OR (a.validToDate IS NOT NULL AND i.businessDate>=a.validToDate))
 THROW 51012, ''Execution is outside its assignment dates'', 1;
END');
EXEC(N'CREATE TRIGGER dbo.TR_Occurrence_Definition ON dbo.TaskOccurrence AFTER INSERT AS
BEGIN
 IF EXISTS (SELECT 1 FROM inserted i JOIN dbo.TaskVersion v ON v.id=i.taskVersionId
 WHERE v.enabled=0 OR v.effectiveFromDate>i.businessDate OR v.required<>i.required
 OR EXISTS (SELECT 1 FROM dbo.TaskVersion newer WHERE newer.taskId=i.taskId
 AND newer.effectiveFromDate<=i.businessDate AND newer.effectiveFromDate>v.effectiveFromDate))
 THROW 51013, ''Occurrence must freeze the effective definition'', 1;
END');
COMMIT TRAN;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT > 0 ROLLBACK TRAN;
 THROW;
END CATCH;
