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
