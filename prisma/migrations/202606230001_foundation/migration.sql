BEGIN TRY

BEGIN TRAN;

-- CreateSchema
IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = N'dbo') EXEC sp_executesql N'CREATE SCHEMA [dbo];';

-- CreateTable
CREATE TABLE [dbo].[Role] (
    [code] NVARCHAR(20) NOT NULL,
    CONSTRAINT [Role_pkey] PRIMARY KEY CLUSTERED ([code])
);

-- CreateTable
CREATE TABLE [dbo].[User] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [tenantId] UNIQUEIDENTIFIER NOT NULL,
    [objectId] UNIQUEIDENTIFIER NOT NULL,
    [roleCode] NVARCHAR(20) NOT NULL,
    [active] BIT NOT NULL CONSTRAINT [User_active_df] DEFAULT 1,
    [version] INT NOT NULL CONSTRAINT [User_version_df] DEFAULT 1,
    CONSTRAINT [User_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [User_tenantId_objectId_key] UNIQUE NONCLUSTERED ([tenantId],[objectId])
);

-- CreateTable
CREATE TABLE [dbo].[Bootstrap] (
    [id] INT NOT NULL,
    [completedAt] DATETIME2 NOT NULL CONSTRAINT [Bootstrap_completedAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [Bootstrap_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[AuditEvent] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [action] NVARCHAR(80) NOT NULL,
    [entityId] UNIQUEIDENTIFIER NOT NULL,
    [actor] NVARCHAR(100) NOT NULL,
    [occurredAt] DATETIME2 NOT NULL CONSTRAINT [AuditEvent_occurredAt_df] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [AuditEvent_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- AddForeignKey
ALTER TABLE [dbo].[User] ADD CONSTRAINT [User_roleCode_fkey] FOREIGN KEY ([roleCode]) REFERENCES [dbo].[Role]([code]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Fixed role vocabulary and singleton bootstrap marker.
ALTER TABLE [dbo].[Role] ADD CONSTRAINT [Role_code_check]
  CHECK ([code] COLLATE Latin1_General_100_BIN2 IN (N'OPERATOR', N'SUPERVISOR', N'TECHNICIAN', N'MANAGER', N'ADMIN'));
ALTER TABLE [dbo].[Bootstrap] ADD CONSTRAINT [Bootstrap_singleton_check] CHECK ([id] = 1);
ALTER TABLE [dbo].[User] ADD CONSTRAINT [User_version_check] CHECK ([version] > 0);
ALTER TABLE [dbo].[User] ADD CONSTRAINT [User_roleCode_check]
  CHECK ([roleCode] COLLATE Latin1_General_100_BIN2 IN (N'OPERATOR', N'SUPERVISOR', N'TECHNICIAN', N'MANAGER', N'ADMIN'));
INSERT INTO [dbo].[Role] ([code]) VALUES (N'OPERATOR'), (N'SUPERVISOR'), (N'TECHNICIAN'), (N'MANAGER'), (N'ADMIN');
-- Dynamic batch permits CREATE TRIGGER inside the atomic migration without GO.
EXEC(N'CREATE TRIGGER [dbo].[AuditEvent_immutable] ON [dbo].[AuditEvent]
INSTEAD OF UPDATE, DELETE AS
BEGIN
  THROW 51001, ''Audit events are append-only'', 1;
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
