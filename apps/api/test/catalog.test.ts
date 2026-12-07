import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { replaceRange, businessDate } from "../src/assignment-range";
import { assignmentInput, deviceInput } from "../src/contracts";
import { requireAssignmentRole, requireCatalogRole } from "../src/catalog";
const date = (d: string) => new Date(d + "T00:00:00Z");
const interval = (from: string, to: string | null, id = "old") => ({
  id,
  performerId: "a",
  version: 3,
  validFromDate: date(from),
  validToDate: to ? date(to) : null,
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
