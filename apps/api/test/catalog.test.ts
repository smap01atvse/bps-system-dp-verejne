import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { replaceRange, businessDate } from "../src/assignment-range";
import { assignmentInput, deviceInput } from "../src/contracts";
import { CatalogService, requireAssignmentRole, requireCatalogRole } from "../src/catalog";
import { Database } from "../src/database";
import { qrMatches } from "../src/fieldwork/fieldwork";
const date = (d: string) => new Date(d + "T00:00:00Z");
const interval = (from: string, to: string | null, id = "old") => ({
  id,
  performerId: "a",
  version: 3,
  validFromDate: date(from),
  validToDate: to ? date(to) : null,
});
function qrFixture(roleCode = "ADMIN", locationId: string | null = null) {
  const before = { id: randomUUID(), plantId: randomUUID(), locationId,
    code: "PUMP", name: "Pump", active: true, version: 1,
    qrCode: "OLD-QR", qrIdentifier: randomUUID() };
  let current = { ...before };
  let collision: object | null = null;
  const events: Record<string, unknown>[] = [];
  const locationWrites: unknown[][] = [];
  const tx = {
    $queryRaw: async () => [],
    $executeRaw: async (_sql: TemplateStringsArray, ...values: unknown[]) => {
      locationWrites.push(values);
      current = { ...current, locationId: _sql.join("").includes("locationId=NULL") ? null : values[0] as string | null };
      return 1;
    },
    user: { findUnique: async () => ({ id: randomUUID(), roleCode, active: true,
      userPlants: [{ plantId: before.plantId }] }) },
    plant: { findUnique: async () => ({ id: before.plantId, active: true }) },
    location: { findFirst: async () => ({ id: randomUUID() }) },
    device: {
      findUnique: async () => current,
      findFirst: async () => collision,
      update: async ({ data }: { data: Record<string, unknown> }) => {
        assert.equal("locationId" in data, false, "Prisma update must not receive a composite relation scalar");
        current = { ...current, ...data, version: current.version + 1 } as typeof current;
        return current;
      },
    },
    auditEvent: { create: async ({ data }: { data: Record<string, unknown> }) => { events.push(data); } },
  };
  const service = new CatalogService({ $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx) } as unknown as Database);
  const identity = { tenantId: randomUUID(), objectId: randomUUID() };
  const input = { code: before.code, name: before.name, locationId: null, active: true,
    expectedVersion: 1, qrCode: "NEW-QR", qrChangeReason: "Poškozený štítek" };
  return { before, service, identity, input, events, locationWrites, current: () => current,
    collide: () => { collision = { id: randomUUID() }; } };
}
test("QR rotation keeps device identity, revokes both old aliases and records the reason", async () => {
  const f = qrFixture();
  const result = await f.service.updateDevice(f.identity, f.before.id, f.input);
  assert.equal(result.id, f.before.id);
  assert.equal(result.version, 2);
  assert.equal(qrMatches("NEW-QR", result), true);
  assert.equal(qrMatches(f.before.qrCode, result), false);
  assert.equal(qrMatches(f.before.qrIdentifier, result), false);
  const event = f.events.find(e => e.action === "DEVICE_QR_CHANGED")!;
  assert.equal(event.reason, f.input.qrChangeReason);
  assert.equal(JSON.parse(event.beforeJson as string).qrCode, f.before.qrCode);
});
test("QR rotation on an already located device preserves its location without resending its FK", async () => {
  const f = qrFixture("ADMIN", randomUUID());
  const result = await f.service.updateDevice(f.identity, f.before.id,
    { ...f.input, locationId: f.before.locationId });
  assert.equal(result.locationId, f.before.locationId);
  assert.equal(result.qrCode, "NEW-QR");
  assert.equal(f.locationWrites.length, 0);
});
test("explicit location change and clearing keep the plant and optimistic version in the transaction", async () => {
  for (const next of [randomUUID(), null]) {
    const f = qrFixture("ADMIN", randomUUID());
    const result = await f.service.updateDevice(f.identity, f.before.id,
      { ...f.input, locationId: next });
    assert.equal(result.locationId, next);
    assert.equal(result.plantId, f.before.plantId);
    assert.equal(result.version, 2);
    assert.deepEqual(f.locationWrites, [next === null ? [f.before.id, 1] : [next, f.before.id, 1]]);
  }
});
test("QR changes reject missing reason, duplicate code, stale version and operator role without writes", async () => {
  for (const scenario of ["reason", "duplicate", "stale", "role"]) {
    const f = qrFixture(scenario === "role" ? "OPERATOR" : "ADMIN");
    if (scenario === "duplicate") f.collide();
    const input = { ...f.input, ...(scenario === "reason" ? { qrChangeReason: undefined } : {}),
      ...(scenario === "stale" ? { expectedVersion: 7 } : {}) };
    await assert.rejects(f.service.updateDevice(f.identity, f.before.id, input));
    assert.deepEqual(f.current(), f.before);
    assert.equal(f.events.length, 0);
  }
});
test("saving an unchanged QR does not rotate its alias or require a change reason", async () => {
  const f = qrFixture();
  const result = await f.service.updateDevice(f.identity, f.before.id,
    { ...f.input, qrCode: f.before.qrCode, qrChangeReason: undefined });
  assert.equal(result.qrIdentifier, f.before.qrIdentifier);
  assert.equal(f.events.filter(e => e.action === "DEVICE_QR_CHANGED").length, 0);
});
test("range replacement preserves left identity and right performer, adjacent boundaries and gaps", () => {
  const change = replaceRange(
    [interval("2026-11-01", null)],
    { from: date("2026-11-20"), to: date("2026-11-25"), performerId: "b" },
    [date("2026-11-18")],
    "2026-11-18",
  );
  assert.ok(change.left[0]);
  assert.equal(change.left[0].id, "old");
  assert.equal(
    change.left[0].validToDate?.toISOString().slice(0, 10),
    "2026-11-20",
  );
  assert.deepEqual(
    change.created.map((a) => [
      a.performerId,
      a.validFromDate.toISOString().slice(0, 10),
    ]),
    [
      ["a", "2026-11-25"],
      ["b", "2026-11-20"],
    ],
  );
  const adjacent = replaceRange(
    [interval("2026-11-18", "2026-11-20")],
    { from: date("2026-11-20"), to: null, performerId: "b" },
    [],
    "2026-11-18",
  );
  assert.equal(adjacent.removed.length, 0);
  assert.equal(adjacent.left.length, 0);
  const gap = replaceRange(
    [],
    { from: date("2026-11-22"), to: date("2026-11-23"), performerId: "b" },
    [],
    "2026-11-18",
  );
  assert.equal(gap.created.length, 1);
});
test("replacement covers several intervals and keeps exclusive end untouched", () => {
  const change = replaceRange(
    [
      interval("2026-11-18", "2026-11-20", "one"),
      interval("2026-11-21", "2026-11-23", "two"),
      interval("2026-11-25", null, "three"),
    ],
    { from: date("2026-11-19"), to: date("2026-11-25"), performerId: "b" },
    [],
    "2026-11-18",
  );
  assert.deepEqual(
    change.removed.map((a) => a.id),
    ["two"],
  );
  assert.deepEqual(
    change.left.map((a) => a.id),
    ["one"],
  );
  assert.equal(change.created.length, 1);
});
test("past and started dates cannot be replaced; today before start is allowed", () => {
  const a = [interval("2026-11-01", null)];
  const range = { from: date("2026-11-18"), to: null, performerId: "b" };
  assert.throws(() =>
    replaceRange(a, range, [date("2026-11-18")], "2026-11-18"),
  );
  assert.throws(() =>
    replaceRange(a, { ...range, from: date("2026-11-17") }, [], "2026-11-18"),
  );
  assert.throws(() =>
    replaceRange(a, { ...range, to: date("2026-11-18") }, [], "2026-11-18"),
  );
  assert.doesNotThrow(() => replaceRange(a, range, [], "2026-11-18"));
  assert.throws(() =>
    replaceRange(
      a,
      { ...range, to: date("2026-11-19") },
      [date("2026-11-20")],
      "2026-11-18",
    ),
  );
});
test("business day follows BPS zone across midnight and DST", () => {
  assert.equal(
    businessDate(new Date("2026-11-18T23:30:00Z"), "Europe/Prague"),
    "2026-11-19",
  );
  assert.equal(
    businessDate(new Date("2026-03-29T01:30:00Z"), "Europe/Prague"),
    "2026-03-29",
  );
  assert.equal(
    businessDate(new Date("2026-10-25T01:30:00Z"), "Europe/Prague"),
    "2026-10-25",
  );
});
test("catalog and assignment role matrix plus strict input contracts", () => {
  for (const roleCode of [
    "ADMIN",
    "SUPERVISOR",
    "TECHNICIAN",
    "MANAGER",
    "OPERATOR",
  ]) {
    const a = { id: "a", roleCode, plantIds: [] };
    if (["ADMIN", "SUPERVISOR"].includes(roleCode))
      assert.doesNotThrow(() => requireCatalogRole(a));
    else assert.throws(() => requireCatalogRole(a));
    if (roleCode === "OPERATOR") assert.throws(() => requireAssignmentRole(a));
    else assert.doesNotThrow(() => requireAssignmentRole(a));
  }
  const dto = {
    performerId: randomUUID(),
    fromDate: "2026-11-20",
    toDate: null,
    reason: "Change",
    expectedGroupVersion: 1,
  };
  assert.equal(assignmentInput.safeParse(dto).success, true);
  for (const update of [
    { toDate: "2026-11-19" },
    { reason: "  " },
    { fromDate: "2026-02-30" },
    { expectedGroupVersion: 0 },
    { createdBy: randomUUID() },
  ])
    assert.equal(
      assignmentInput.safeParse({ ...dto, ...update }).success,
      false,
    );
  assert.equal(
    deviceInput.safeParse({
      plantId: randomUUID(),
      locationId: null,
      code: "D",
      name: "Device",
      qrIdentifier: randomUUID(),
    }).success,
    false,
  );
});

test("overlap outside a replacement is rejected instead of persisting an ambiguous schedule", () => {
  assert.throws(() =>
    replaceRange(
      [
        interval("2026-11-18", "2026-11-22", "a"),
        interval("2026-11-20", "2026-11-24", "b"),
      ],
      { from: date("2026-11-25"), to: null, performerId: "c" },
      [],
      "2026-11-18",
    ),
  );
});
