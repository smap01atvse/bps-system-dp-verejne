import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
const run = (cmd, args, extra = {}) =>
  spawnSync(cmd, args, { encoding: "utf8", env: { ...process.env, ...extra } });
test("release preparation rejects missing Entra public settings before any build", () => {
  const r = run(process.execPath, ["scripts/prepare-release.mjs"], {
    VITE_ENTRA_TENANT_ID: "",
    VITE_ENTRA_SPA_CLIENT_ID: "",
    VITE_ENTRA_API_SCOPE: "",
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /Release requires/);
});
test("production preflight rejects development and never prints credentials", () => {
  const r = run(process.execPath, ["scripts/production-check.mjs"], {
    NODE_ENV: "test",
    DATABASE_URL: "sqlserver://localhost;password=never-log-this",
  });
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(r.stdout + r.stderr, /never-log-this/);
  assert.match(r.stderr, /Production preflight failed/);
});
test("Azure restore refuses production-shaped destination before invoking Azure CLI", () => {
  const r = run("bash", ["scripts/restore-azure.sh"], {
    AZURE_RESOURCE_GROUP: "r",
    AZURE_SQL_SERVER: "s",
    AZURE_SQL_SOURCE_DB: "bps",
    AZURE_SQL_RESTORE_DB: "bps",
    AZURE_SQL_RESTORE_TIME: "2026-11-19T08:00:00Z",
    BPS_RESTORE_CONFIRM: "create-isolated-copy",
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /Unsafe restore target/);
});
test("Azure restore requires explicit isolated-copy confirmation", () => {
  const r = run("bash", ["scripts/restore-azure.sh"], {
    AZURE_RESOURCE_GROUP: "r",
    AZURE_SQL_SERVER: "s",
    AZURE_SQL_SOURCE_DB: "bps",
    AZURE_SQL_RESTORE_DB: "bps_restore_test",
    AZURE_SQL_RESTORE_TIME: "2026-11-19T08:00:00Z",
    BPS_RESTORE_CONFIRM: "",
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /confirmation missing/);
});

test("test database URL replacement does not interpret password contents or duplicate database options", async () => {
  const { isolatedUrl } = await import("./sql-url.mjs");
  const url =
    "sqlserver://localhost;database=bps_test;password={a;database=production};encrypt=true";
  assert.equal(
    isolatedUrl(url, "bps_upgrade_test_012345abcdef"),
    "sqlserver://localhost;database=bps_upgrade_test_012345abcdef;password={a;database=production};encrypt=true",
  );
  assert.throws(() =>
    isolatedUrl(url + ";database=production", "bps_upgrade_test_012345abcdef"),
  );
  assert.throws(() => isolatedUrl(url, "bps"));
});

test("reset guard rejects a production URL even if its password contains a test database option", async () => {
  const { assertTestDatabase } = await import("./sql-url.mjs");
  assert.throws(() =>
    assertTestDatabase(
      "sqlserver://localhost;database=bps;password={x;database=bps_test;}",
    ),
  );
  assert.throws(() =>
    assertTestDatabase("sqlserver://localhost;database=bps_test;database=bps"),
  );
  assert.doesNotThrow(() =>
    assertTestDatabase(
      "sqlserver://localhost;database=bps_test;password={x;database=other;}",
    ),
  );
});
