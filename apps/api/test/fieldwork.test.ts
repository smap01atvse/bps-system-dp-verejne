import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { normaliseImage, qrMatches } from "../src/fieldwork/fieldwork";
import { documentInput } from "../src/fieldwork/contracts";
test("QR identifiers match the selected device only; URLs and prefixes are rejected", () => {
  const d = {
    qrCode: "VYS00001",
    qrIdentifier: "a0d2b643-6ac2-4c6f-b269-d10cc3cd4732",
  };
  assert.ok(qrMatches(d.qrCode, d));
  assert.ok(qrMatches(d.qrIdentifier.toUpperCase(), d));
  for (const code of [
    "VYS00002",
    "VYS00001x",
    "https://site/" + d.qrIdentifier,
    "",
  ])
    assert.equal(qrMatches(code, d), false);
});
test("photos are decoded, normalized to bounded JPEG and stripped of metadata", async () => {
  const input = await sharp({
    create: { width: 32, height: 24, channels: 3, background: "#ff0000" },
  })
    .png()
    .withMetadata()
    .toBuffer();
  const result = await normaliseImage(input.toString("base64"), "image/png"),
    meta = await sharp(result).metadata();
  assert.equal(meta.format, "jpeg");
  assert.equal(meta.exif, undefined);
  assert.equal(meta.icc, undefined);
  assert.ok(result.length < 262144);
  await assert.rejects(normaliseImage(input.toString("base64"), "image/jpeg"));
  await assert.rejects(
    normaliseImage(
      Buffer.from("<svg>bad</svg>").toString("base64"),
      "image/png",
    ),
  );
  await assert.rejects(normaliseImage("invalid!", "image/png"));
  await assert.rejects(
    normaliseImage(Buffer.alloc(262145).toString("base64"), "image/png"),
  );
});
test("device documentation accepts HTTPS links without credentials", () => {
  const base = { id: "a0d2b643-6ac2-4c6f-b269-d10cc3cd4732", title: "Návod" };
  assert.ok(
    documentInput.safeParse({
      ...base,
      url: "https://docs.example.invalid/manual.pdf",
    }).success,
  );
  for (const url of [
    "not a URL",
    "javascript:alert(1)",
    "http://example.invalid",
    "https://user:password@example.invalid",
  ])
    assert.equal(documentInput.safeParse({ ...base, url }).success, false);
});


test("reference photos can be added today before any execution, replayed once and remain device resources", async () => {
  const { FieldworkService } = await import("../src/fieldwork/fieldwork");
  const { randomUUID } = await import("node:crypto");
  const plantId = randomUUID(), deviceId = randomUUID(), actorId = randomUUID();
  let roleCode = "SUPERVISOR";
  let membership = true;
  const files: Record<string, unknown>[] = [], audits: Record<string, unknown>[] = [];
  const tx = {
    $queryRaw: async () => [],
    user: { findUnique: async () => ({ id: actorId, active: true, roleCode, userPlants: membership ? [{ plantId }] : [] }) },
    plant: { findUnique: async () => ({ id: plantId, active: true, timeZone: "Europe/Prague" }) },
    device: { findUnique: async () => ({ id: deviceId, active: true, plantId }) },
    fieldAttachment: {
      findUnique: async ({ where }: { where: { id: string } }) => files.find((f) => f.id === where.id),
      count: async () => files.length,
      create: async ({ data }: { data: Record<string, unknown> }) => { const f = { ...data, createdAt: new Date() }; files.push(f); return f; },
      findMany: async () => files,
    },
    deviceDocument: { findMany: async () => [] },
    auditEvent: { create: async ({ data }: { data: Record<string, unknown> }) => { audits.push(data); } },
  };
  const db = { ...tx, $transaction: async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx) };
  const service = new FieldworkService(db as unknown as import("../src/database").Database,
    { now: () => { throw new Error("Reference uploads must not depend on the execution day"); } });
  const identity = { tenantId: randomUUID(), objectId: randomUUID() };
  const image = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#6699aa" } }).png().toBuffer();
  const body = { id: randomUUID(), title: "Referenční zařízení", mime: "image/png", base64: image.toString("base64") };
  const first = await service.addFile(identity, deviceId, body);
  assert.equal(first.kind, "REFERENCE");
  assert.equal(files[0]!.occurrenceId, null);
  await service.addFile(identity, deviceId, body);
  assert.equal(files.length, 1);
  assert.equal(audits.length, 1);
  assert.equal((await service.resources(identity, deviceId)).files[0]!.id, body.id);
  roleCode = "OPERATOR";
  await assert.rejects(service.addFile(identity, deviceId, { ...body, id: randomUUID() }));
  roleCode = "SUPERVISOR"; membership = false;
  await assert.rejects(service.addFile(identity, deviceId, { ...body, id: randomUUID() }));
  assert.equal(files.length, 1);
});
