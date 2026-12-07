-- Only dedicated local Developer instance. Never run against production.
IF DB_ID(N'bps_dev') IS NULL CREATE DATABASE [bps_dev];
GO
IF DB_ID(N'bps_shadow') IS NULL CREATE DATABASE [bps_shadow];
GO
IF DB_ID(N'bps_test') IS NULL CREATE DATABASE [bps_test];
GO
