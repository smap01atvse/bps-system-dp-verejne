-- Historical assignment identity and date coverage must survive range replacement.
-- Overlap prevention is performed under the TaskGroup UPDLOCK,HOLDLOCK in the service.
CREATE TRIGGER dbo.TR_Assignment_History ON dbo.TaskGroupAssignment
AFTER UPDATE, DELETE AS
BEGIN
  SET NOCOUNT ON;
  IF EXISTS (
    SELECT 1 FROM deleted d
    JOIN dbo.DailyGroupExecution e ON e.assignmentId=d.id
    LEFT JOIN inserted i ON i.id=d.id
    WHERE i.id IS NULL OR i.plantId<>d.plantId OR i.taskGroupId<>d.taskGroupId
      OR i.performerId<>d.performerId
      OR e.businessDate<i.validFromDate
      OR (i.validToDate IS NOT NULL AND e.businessDate>=i.validToDate)
  ) THROW 51010, 'Historical assignment is protected', 1;
END;
