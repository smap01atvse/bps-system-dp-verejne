-- Run after migrations, as deployment administrator, in the application database.
-- Create a contained user separately with deployment-managed credentials.
-- Then ALTER ROLE bps_runtime ADD MEMBER [your_runtime_user]. Never use sa/db_owner.
IF DATABASE_PRINCIPAL_ID(N'bps_runtime') IS NULL CREATE ROLE [bps_runtime];
GRANT SELECT ON SCHEMA::dbo TO [bps_runtime];
GRANT INSERT, UPDATE ON dbo.[User] TO [bps_runtime];
GRANT INSERT, UPDATE ON dbo.UserPlant TO [bps_runtime];
GRANT INSERT, UPDATE ON dbo.Plant TO [bps_runtime];
GRANT INSERT, UPDATE ON dbo.Location TO [bps_runtime];
GRANT INSERT ON dbo.AuditEvent TO [bps_runtime];
DENY UPDATE, DELETE ON dbo.AuditEvent TO [bps_runtime];
DENY INSERT, UPDATE, DELETE ON dbo.Bootstrap TO [bps_runtime];
DENY INSERT, UPDATE, DELETE ON dbo.Role TO [bps_runtime];
DENY ALTER ON SCHEMA::dbo TO [bps_runtime];
GRANT INSERT, UPDATE ON dbo.Device TO [bps_runtime];
GRANT INSERT, UPDATE ON dbo.TaskGroup TO [bps_runtime];
GRANT INSERT, UPDATE, DELETE ON dbo.TaskGroupAssignment TO [bps_runtime];
-- Definition publication and assigned execution start (I1-06/07).
GRANT INSERT ON dbo.Task TO [bps_runtime];
GRANT INSERT ON dbo.TaskVersion TO [bps_runtime];
GRANT INSERT ON dbo.TaskScheduleException TO [bps_runtime];
DENY UPDATE, DELETE ON dbo.TaskScheduleException TO [bps_runtime];
DENY UPDATE, DELETE ON dbo.Task TO [bps_runtime];
-- Migration 011 protects future corrections; used definitions stay immutable.
GRANT UPDATE ON dbo.TaskVersion TO [bps_runtime];
DENY DELETE ON dbo.TaskVersion TO [bps_runtime];
GRANT INSERT ON dbo.DailyGroupExecution TO [bps_runtime];
GRANT INSERT ON dbo.TaskOccurrence TO [bps_runtime];
DENY UPDATE, DELETE ON dbo.TaskOccurrence TO [bps_runtime];

GRANT INSERT ON dbo.DeviceReading TO [bps_runtime];
DENY UPDATE, DELETE ON dbo.DeviceReading TO [bps_runtime];

-- I1-09: workflow writes remain constrained by triggers; final history is append-only.
GRANT UPDATE ON dbo.DailyGroupExecution TO [bps_runtime];
GRANT INSERT, UPDATE ON dbo.InspectionResult TO [bps_runtime];
GRANT INSERT ON dbo.Inspection TO [bps_runtime];

DENY DELETE ON dbo.DailyGroupExecution TO [bps_runtime];
DENY DELETE ON dbo.InspectionResult TO [bps_runtime];
DENY UPDATE, DELETE ON dbo.Inspection TO [bps_runtime];

-- Migrations are a deployment concern, including their ledger and any new DDL.
DENY SELECT, INSERT, UPDATE, DELETE ON dbo._prisma_migrations TO [bps_runtime];

-- I2: private resources and append-only QR/synchronization evidence (migration 012).
GRANT INSERT ON dbo.DeviceVerification TO [bps_runtime];
GRANT INSERT ON dbo.FieldAttachment TO [bps_runtime];
GRANT INSERT ON dbo.DeviceDocument TO [bps_runtime];
GRANT INSERT ON dbo.SyncReceipt TO [bps_runtime];
DENY UPDATE, DELETE ON dbo.DeviceVerification TO [bps_runtime];
DENY UPDATE, DELETE ON dbo.FieldAttachment TO [bps_runtime];
DENY UPDATE, DELETE ON dbo.DeviceDocument TO [bps_runtime];
DENY UPDATE, DELETE ON dbo.SyncReceipt TO [bps_runtime];

-- I3 report review and immutable notification evidence (clean migration 013).
GRANT INSERT ON dbo.ReportReview TO bps_runtime;
DENY UPDATE, DELETE ON dbo.ReportReview TO bps_runtime;
GRANT INSERT, UPDATE ON dbo.NotificationDelivery TO bps_runtime;
DENY DELETE ON dbo.NotificationDelivery TO bps_runtime;
GRANT INSERT ON dbo.NotificationAttempt TO bps_runtime;
DENY UPDATE, DELETE ON dbo.NotificationAttempt TO bps_runtime;

-- I3 corrected report-driven service inspections (013).
GRANT INSERT, UPDATE ON dbo.ConfirmedFault TO bps_runtime;
DENY DELETE ON dbo.ConfirmedFault TO bps_runtime;
GRANT INSERT ON dbo.ServiceInspection TO bps_runtime;
GRANT INSERT ON dbo.ServiceInspectionItem TO bps_runtime;
DENY UPDATE, DELETE ON dbo.ServiceInspection TO bps_runtime;
DENY UPDATE, DELETE ON dbo.ServiceInspectionItem TO bps_runtime;


GRANT INSERT ON dbo.NotificationEvent TO bps_runtime;
DENY UPDATE, DELETE ON dbo.NotificationEvent TO bps_runtime;
-- I4 reporting, notices and SharePoint delivery evidence (014).
GRANT INSERT, UPDATE ON dbo.Notice TO bps_runtime;
DENY DELETE ON dbo.Notice TO bps_runtime;
GRANT INSERT ON dbo.ExportArtifact TO bps_runtime;
DENY UPDATE, DELETE ON dbo.ExportArtifact TO bps_runtime;
GRANT INSERT, UPDATE ON dbo.SharePointDelivery TO bps_runtime;
DENY DELETE ON dbo.SharePointDelivery TO bps_runtime;
GRANT INSERT ON dbo.SharePointAttempt TO bps_runtime;
DENY UPDATE, DELETE ON dbo.SharePointAttempt TO bps_runtime;
