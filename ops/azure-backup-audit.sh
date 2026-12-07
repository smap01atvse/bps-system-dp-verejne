#!/usr/bin/env bash
# Read-only inventory. Azure CLI must already be logged in to the correct tenant.
set -euo pipefail
: "${AZURE_RESOURCE_GROUP:?Set resource group}"
: "${AZURE_SQL_SERVER:?Set logical server name, without .database.windows.net}"
: "${AZURE_SQL_DATABASE:?Set application database name}"
command -v az >/dev/null
az sql db show --resource-group "$AZURE_RESOURCE_GROUP" --server "$AZURE_SQL_SERVER" --name "$AZURE_SQL_DATABASE" --query '{name:name,status:status,tier:sku.tier,serviceObjective:currentServiceObjectiveName,maxSizeBytes:maxSizeBytes,earliestRestoreDate:earliestRestoreDate,backupRedundancy:currentBackupStorageRedundancy,requestedBackupRedundancy:requestedBackupStorageRedundancy}' --output json
az sql db str-policy show --resource-group "$AZURE_RESOURCE_GROUP" --server "$AZURE_SQL_SERVER" --name "$AZURE_SQL_DATABASE" --output json
az sql db ltr-policy show --resource-group "$AZURE_RESOURCE_GROUP" --server "$AZURE_SQL_SERVER" --name "$AZURE_SQL_DATABASE" --output json
