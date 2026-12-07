-- A task keeps its plant, group and device for its entire lifetime.
-- Definition changes append TaskVersion rows; an actual move creates a new task.
CREATE TRIGGER dbo.TR_Task_Identity ON dbo.Task
INSTEAD OF UPDATE, DELETE AS
BEGIN
  THROW 51011, 'Task identity is immutable; publish a definition or create a new task', 1;
END;
