#!/usr/bin/env bash
set -euo pipefail
: "${AZURE_RESOURCE_GROUP:?Set resource group}"
: "${AZURE_SQL_SERVER:?Set logical SQL server}"
: "${AZURE_SQL_SOURCE_DB:?Set source database}"
: "${AZURE_SQL_RESTORE_DB:?Set NEW isolated restore database}"
: "${AZURE_SQL_RESTORE_TIME:?Set exact UTC recovery point}"
[[ "${BPS_RESTORE_CONFIRM:-}" == create-isolated-copy ]] || { echo 'Restore confirmation missing.' >&2; exit 1; }
[[ "$AZURE_SQL_RESTORE_DB" =~ ^bps_restore_[A-Za-z0-9_]+$ && "${AZURE_SQL_RESTORE_DB,,}" != "${AZURE_SQL_SOURCE_DB,,}" ]] || { echo 'Unsafe restore target.' >&2; exit 1; }
[[ "$AZURE_SQL_RESTORE_TIME" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$ ]] || { echo 'Use UTC ISO recovery time.' >&2; exit 1; }
# A successful inventory is required; permission/network failures never mean target absent.
databases=$(az sql db list --resource-group "$AZURE_RESOURCE_GROUP" --server "$AZURE_SQL_SERVER" --query '[].name' --output tsv)
while IFS= read -r name; do [[ "${name,,}" != "${AZURE_SQL_RESTORE_DB,,}" ]] || { echo 'Restore target already exists.' >&2; exit 1; }; done <<< "$databases"
az sql db restore --resource-group "$AZURE_RESOURCE_GROUP" --server "$AZURE_SQL_SERVER" --name "$AZURE_SQL_SOURCE_DB" --dest-name "$AZURE_SQL_RESTORE_DB" --time "$AZURE_SQL_RESTORE_TIME" --output json
# Do not connect any production API. Quarantine copied users and validate per recovery runbook.
