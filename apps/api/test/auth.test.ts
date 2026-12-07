import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { generateKeyPair, SignJWT, createLocalJWKSet, exportJWK } from "jose";
import { verifyAccessToken } from "../src/auth";
import { mayManageUser } from "../src/policy";
test("Entra cryptography and access-token claims: valid identity and rejection matrix", async () => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const keys = createLocalJWKSet({
    keys: [{ ...(await exportJWK(publicKey)), kid: "unit-test", alg: "RS256" }],
  });
  const config = {
    tenantId: randomUUID(),
    audience: randomUUID(),
    clientId: randomUUID(),
    scope: "access_as_user",
  };
  const oid = randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    tid: config.tenantId,
    oid,
    ver: "2.0",
    azp: config.clientId,
    scp: config.scope,
    iss: `https://login.microsoftonline.com/${config.tenantId}/v2.0`,
    aud: config.audience,
    iat: now,
    nbf: now - 1,
    exp: now + 300,
  };
  const sign = (patch: object) =>
    new SignJWT({ ...claims, ...patch })
      .setProtectedHeader({ alg: "RS256", kid: "unit-test" })
      .sign(privateKey);
  assert.deepEqual(await verifyAccessToken(await sign({}), config, keys), {
    tenantId: config.tenantId,
    objectId: oid,
  });
  assert.deepEqual(await verifyAccessToken(await sign({email:"operator@example.invalid"}),config,keys), {
    tenantId:config.tenantId,objectId:oid,email:"operator@example.invalid",
  });
  assert.deepEqual(await verifyAccessToken(await sign({email:"invalid",preferred_username:"fake@example.invalid"}),config,keys), {
    tenantId:config.tenantId,objectId:oid,
  });
  for (const patch of [
    { tid: randomUUID() },
    { aud: randomUUID() },
    { azp: randomUUID() },
    { iss: "https://attacker.invalid" },
    { scp: "different" },
    { scp: undefined },
    { idtyp: "app" },
    { oid: "invalid" },
    { ver: "1.0" },
    { exp: now - 20 },
    { exp: undefined },
    { nbf: now + 100 },
  ]) {
    await assert.rejects(
      verifyAccessToken(await sign(patch), config, keys),
      JSON.stringify(patch),
    );
  }
  const other = await generateKeyPair("RS256");
  const forged = await new SignJWT(claims)
    .setProtectedHeader({ alg: "RS256", kid: "unit-test" })
    .sign(other.privateKey);
  await assert.rejects(verifyAccessToken(forged, config, keys));
});
test("manager may only change ordinary targets wholly within own scope", () => {
  const actor = { id: "manager", roleCode: "MANAGER", plantIds: ["A"] };
  const target = { id: "operator", roleCode: "OPERATOR", plantIds: ["A"] };
  mayManageUser(actor, target, "TECHNICIAN");
  for (const roleCode of ["OPERATOR", "SUPERVISOR", "TECHNICIAN"])
    assert.throws(() =>
      mayManageUser({ ...actor, roleCode }, target, "OPERATOR"),
    );
  for (const patch of [
    { id: "manager" },
    { roleCode: "ADMIN" },
    { roleCode: "MANAGER" },
    { plantIds: ["A", "B"] },
    { plantIds: [] },
  ])
    assert.throws(() =>
      mayManageUser(actor, { ...target, ...patch }, "OPERATOR"),
    );
  for (const role of ["MANAGER", "ADMIN"])
    assert.throws(() => mayManageUser(actor, target, role));
  mayManageUser(
    { ...actor, roleCode: "ADMIN" },
    { ...target, plantIds: ["B"] },
    "ADMIN",
  );
});
