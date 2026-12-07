import { test } from "node:test";
import assert from "node:assert/strict";
import { parseConfig } from "../src/config";
import { bootstrapInput } from "../src/bootstrap-admin";
const entra = {
  ENTRA_TENANT_ID: "ddccf2f0-a202-416f-b2f4-77e38a441a88",
  ENTRA_API_CLIENT_ID: "e0ce9427-251c-471d-aa8e-17c8e1536f53",
  ENTRA_SPA_CLIENT_ID: "d16f819d-5122-4817-9cf6-bdf9713d0735",
  ENTRA_SCOPE: "access_as_user",
};
const url =
  "sqlserver://localhost:1433;database=bps_test;encrypt=true;trustServerCertificate=false";
test("valid production config accepts verified TLS", () => {
  assert.equal(
    parseConfig({ ...entra, NODE_ENV: "production", DATABASE_URL: url }).PORT,
    3000,
  );
});
test("missing config fails without exposing secrets", () => {
  assert.throws(
    () => parseConfig({ DATABASE_URL: "a-secret" }),
    (e) => e instanceof Error && !e.message.includes("a-secret"),
  );
});
test("production rejects unverified certificate", () => {
  assert.throws(() =>
    parseConfig({
      ...entra,
      NODE_ENV: "production",
      DATABASE_URL: url.replace("false", "true"),
    }),
  );
});
test("rejects non-SQL Server, invalid environment, invalid port and plaintext SQL", () => {
  for (const env of [
    { NODE_ENV: "test", DATABASE_URL: "sqlite://foo" },
    { NODE_ENV: "prod", DATABASE_URL: url },
    { ...entra, NODE_ENV: "production", DATABASE_URL: url, PORT: "0" },
    {
      NODE_ENV: "development",
      DATABASE_URL: url.replace("encrypt=true", "encrypt=false"),
    },
  ])
    assert.throws(() => parseConfig(env));
});
test("bootstrap only accepts Entra GUID identities", () => {
  assert.equal(
    bootstrapInput.safeParse({ tenantId: "admin@example.com", objectId: "1" })
      .success,
    false,
  );
  assert.equal(
    bootstrapInput.safeParse({
      tenantId: "ddccf2f0-a202-416f-b2f4-77e38a441a88",
      objectId: "e0ce9427-251c-471d-aa8e-17c8e1536f53",
    }).success,
    true,
  );
});
test("TLS declarations in a password or duplicated options cannot bypass validation", () => {
  for (const db of [
    "sqlserver://localhost;password={x;encrypt=true;trustServerCertificate=false}",
    url + ";encrypt=false",
    url + ";trustServerCertificate=true",
  ])
    assert.throws(() =>
      parseConfig({ ...entra, NODE_ENV: "production", DATABASE_URL: db }),
    );
});

test("production requires complete Entra configuration and defaults to loopback", () => {
  assert.throws(() =>
    parseConfig({ NODE_ENV: "production", DATABASE_URL: url }),
  );
  assert.equal(
    parseConfig({ ...entra, NODE_ENV: "production", DATABASE_URL: url })
      .API_BIND,
    "127.0.0.1",
  );
});
