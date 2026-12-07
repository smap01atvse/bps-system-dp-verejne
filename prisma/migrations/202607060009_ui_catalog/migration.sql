BEGIN TRY
  BEGIN TRANSACTION;
  ALTER TABLE dbo.Device ADD qrCode NVARCHAR(40) NULL;
  EXEC(N';WITH numbered AS (
    SELECT d.id, UPPER(p.code) AS prefix, ROW_NUMBER() OVER(PARTITION BY d.plantId ORDER BY d.id) AS n
    FROM dbo.Device d JOIN dbo.Plant p ON p.id=d.plantId
  ) UPDATE d SET qrCode=n.prefix + CASE WHEN n.n<100000 THEN RIGHT(N''00000''+CONVERT(NVARCHAR(20),n.n),5) ELSE CONVERT(NVARCHAR(20),n.n) END
    FROM dbo.Device d JOIN numbered n ON n.id=d.id');
  EXEC(N'CREATE UNIQUE INDEX Device_qrCode_unique ON dbo.Device(qrCode) WHERE qrCode IS NOT NULL');
  ALTER TABLE dbo.Inspection ADD performerEmail NVARCHAR(254) NULL;
  -- No email was stored previously. Do not invent historical addresses.
  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;
