import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
async function virtualCamera(page: Page) {
  const source = "data:image/png;base64," + readFileSync("tests/browser-visual/fixtures/device-qr.png").toString("base64");
  await page.addInitScript((src) => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { configurable: true, value: async () => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 640;
      const context = canvas.getContext("2d")!;
      context.fillStyle = "white";
      context.fillRect(0, 0, 640, 640);
      context.drawImage(image, 100, 100, 440, 440);
      return canvas.captureStream(10);
    }});
  }, source);
}
test("I2: selected device gates results; lost connection survives reload and synchronizes explicitly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/?i2=1");
  await page.getByRole("button", { name: "Denní plán", exact: true }).click();
  await page.getByRole("button", { name: "Přehled okruhu" }).click();
  await page.getByRole("button", { name: "Vyplnit kontrolu" }).click();
  await expect(
    page.getByRole("heading", { name: "Skenovat QR kód" }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: "Bez závady" })).toHaveCount(0);
  await page
    .getByText("Zadat kód ze štítku", { exact: true })
    .click();
  await page.getByLabel("Náhradní zadání kódu ze štítku").fill("WRONG");
  await page.getByRole("button", { name: "Ověřit kód" }).click();
  await expect(page.getByRole("alert")).toContainText("QR");
  await page.getByLabel("Náhradní zadání kódu ze štítku").fill("VYS00001");
  await page.getByRole("button", { name: "Ověřit kód" }).click();
  await page.getByRole("radio", { name: "Informace", exact: true }).check();
  await page
    .getByLabel("Komentář (povinný)")
    .fill("Stroj odstaven; koncept při výpadku");
  await page.evaluate(() =>
    sessionStorage.setItem("fixture-network-failure", "1"),
  );
  await page.getByRole("button", { name: "Uložit koncept výsledku" }).click();
  await expect(page.getByRole("alert")).toContainText("pouze v tomto zařízení");
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Místní fronta" }),
  ).toContainText("Stroj odstaven");
  await page.evaluate(() =>
    sessionStorage.removeItem("fixture-network-failure"),
  );
  await page
    .getByRole("button", { name: "Synchronizovat", exact: true })
    .click();
  await expect(page.getByRole("region", { name: "Místní fronta" })).toHaveCount(
    0,
  );
});

test("I2: an automatic live camera stream unlocks the device and an unsaved form restores after reload", async ({
  page,
}) => {
  await virtualCamera(page);
  await page.goto("/?i2=1");
  await page.getByRole("button", { name: "Denní plán", exact: true }).click();
  await page.getByRole("button", { name: "Přehled okruhu" }).click();
  await page.getByRole("button", { name: "Vyplnit kontrolu" }).click();
  await expect(page.locator(".qr-scanner input[type=file]")).toHaveCount(0);
  await page.getByRole("radio", { name: "Informace", exact: true }).check();
  await page
    .getByLabel("Komentář (povinný)")
    .fill("Rozepsaný formulář bez odeslání");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise((resolve) => {
            const r = indexedDB.open("bps-fieldwork-v1", 1);
            r.onsuccess = () => {
              const db = r.result,
                t = db.transaction("records"),
                q = t.objectStore("records").getAll();
              q.onsuccess = () => {
                resolve(
                  q.result.some(
                    (v) =>
                      v.key.includes(":form:") &&
                      v.value.comment === "Rozepsaný formulář bez odeslání",
                  ),
                );
                db.close();
              };
            };
          }),
      ),
    )
    .toBe(true);
  await page.reload();
  await page.getByRole("button", { name: "Denní plán", exact: true }).click();
  await page.getByRole("button", { name: "Přehled okruhu" }).click();
  await page.getByRole("button", { name: "Vyplnit kontrolu" }).click();
  await expect(page.getByLabel("Komentář (povinný)")).toHaveValue(
    "Rozepsaný formulář bez odeslání",
  );
  await expect(page.getByRole("status")).toContainText(
    "Obnoven rozepsaný formulář",
  );
});

test("I2: photos are staged, a failed upload preserves the form, and Save uploads before the result", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/?i2=1");
  await page.getByRole("button", { name: "Denní plán", exact: true }).click();
  await page.getByRole("button", { name: "Přehled okruhu" }).click();
  await page.getByRole("button", { name: "Vyplnit kontrolu" }).click();
  await page
    .getByText("Zadat kód ze štítku", { exact: true })
    .click();
  await page.getByLabel("Náhradní zadání kódu ze štítku").fill("VYS00001");
  await page.getByRole("button", { name: "Ověřit kód" }).click();
  await page.getByRole("radio", { name: "Bez závady", exact: true }).check();
  await page
    .getByLabel("Vložit fotografie ze složky", { exact: true })
    .setInputFiles("tests/browser-visual/fixtures/device-qr.png");
  await expect(
    page.getByText("Připravená k uložení", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem("fixture-photo-saved")),
  ).toBeNull();
  await page.evaluate(() =>
    sessionStorage.setItem("fixture-photo-failure", "1"),
  );
  await page.getByRole("button", { name: "Uložit koncept výsledku" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Fotografii se nepodařilo uložit",
  );
  await expect(
    page.getByRole("radio", { name: "Bez závady", exact: true }),
  ).toBeChecked();
  expect(
    await page.evaluate(() => sessionStorage.getItem("fixture-photo-saved")),
  ).toBeNull();
  await page.evaluate(() => sessionStorage.removeItem("fixture-photo-failure"));
  await page.getByRole("button", { name: "Uložit koncept výsledku" }).click();
  await expect(
    page.getByRole("button", { name: "Upravit výsledek" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(sessionStorage.getItem("fixture-photos") ?? "[]").length,
    ),
  ).toBe(1);
  expect(
    await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem("fixture-save-order") ?? "[]"),
    ),
  ).toEqual(["photo", "result"]);
  await page.getByRole("button", { name: "Upravit výsledek" }).click();
  await page
    .getByRole("button", { name: /Zvětšit fotografii kontroly/ })
    .click();
  await expect(page.getByRole("dialog").last().getByRole("img")).toBeVisible();
});

test("I2: QR framing and photo/history composition stay usable on tablet and phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto("/?i2=1&photos=1");
  await page.getByRole("button", { name: "Denní plán", exact: true }).click();
  await page.getByRole("button", { name: "Přehled okruhu" }).click();
  await page.getByRole("button", { name: "Vyplnit kontrolu" }).click();
  await expect(
    page.getByRole("heading", { name: "Skenovat QR kód" }),
  ).toBeVisible();
  const frame = await page.locator(".qr-target").boundingBox();
  expect(frame!.width).toBe(frame!.height);
  if (process.env.BPS_UI_REVIEW)
    await page.screenshot({ path: "/tmp/i2-qr-review.png" });
  await page
    .getByText("Zadat kód ze štítku", { exact: true })
    .click();
  await page.getByLabel("Náhradní zadání kódu ze štítku").fill("VYS00001");
  await page.getByRole("button", { name: "Ověřit kód" }).click();
  await page.getByRole("radio", { name: "Informace", exact: true }).check();
  await page.getByLabel("Komentář (povinný)").fill("Stroj je demontován.");
  await expect(
    page.getByText("Historie kontrol", { exact: true }).last(),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Syntetický referenční snímek" }),
  ).toBeVisible();
  const reference = await page.locator(".reference-photo").boundingBox(),
    upload = await page.locator(".photo-upload-box").boundingBox();
  expect(reference!.x + reference!.width).toBeLessThan(upload!.x);
  expect(Math.abs(reference!.y - upload!.y)).toBeLessThan(1);
  expect(Math.abs(reference!.width - upload!.width)).toBeLessThan(1);
  const history = await page.locator(".inline-task-history").boundingBox();
  expect(history!.y).toBeGreaterThan(reference!.y + reference!.height);
  if (process.env.BPS_UI_REVIEW)
    await page.screenshot({ path: "/tmp/i2-form-review.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    await page
      .getByRole("dialog")
      .evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth),
  ).toBe(true);
  for (const name of ["Vložit ze složky", "Vyfotit"]) {
    const button = page.getByRole("button", { name, exact: true });
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }
  if (process.env.BPS_UI_REVIEW)
    await page.screenshot({ path: "/tmp/i2-mobile-review.png" });
});

test("I2: scanner in the plan selects the device before showing its controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?i2=1&photos=1");
  await page.getByRole("button", { name: "Denní plán", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /HUNNING – Kontrola hladiny/ }),
  ).toHaveCount(0);
  const scan = page.getByRole("button", {
    name: "Skenovat QR kód",
    exact: true,
  });
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const bounds = await scan.boundingBox();
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(scan).toBeVisible();
  await scan.click();
  await page
    .getByText("Zadat kód ze štítku", { exact: true })
    .click();
  await page.getByLabel("Náhradní zadání kódu ze štítku").fill("VYS00999");
  await page.getByRole("button", { name: "Ověřit kód" }).click();
  await expect(page.getByRole("alert")).toContainText("QR neodpovídá");
  expect(
    await page.evaluate(() => sessionStorage.getItem("fixture-qr")),
  ).toBeNull();
  await page.getByLabel("Náhradní zadání kódu ze štítku").fill("VYS00001");
  await page.getByRole("button", { name: "Ověřit kód" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("#plan-device-g1-d1")).toBeFocused();
  await page
    .getByRole("button", { name: /HUNNING – Kontrola hladiny/ })
    .click();
  await expect(
    page.getByRole("radio", { name: "Bez závady", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("radio", { name: "Bez závady", exact: true }),
  ).not.toBeChecked();
  await page.getByRole("radio", { name: "Informace", exact: true }).check();
  await expect(
    page.getByText("*Při stavu „INFORMACE“ je nutné vyplnit textovou hodnotu."),
  ).toBeVisible();
});

test("I2: opening a locked device starts its QR dialog and verification survives reload", async ({
  page,
}) => {
  await virtualCamera(page);
  await page.goto("/?i2=1");
  await page.getByRole("button", { name: "Denní plán", exact: true }).click();
  await page.locator(".device-locked>summary").click();
  await expect(
    page.getByRole("heading", { name: "Skenovat QR kód" }),
  ).toBeVisible();
  await expect(page.locator(".qr-scanner input[type=file]")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /HUNNING – Kontrola hladiny/ }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Denní plán", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /HUNNING – Kontrola hladiny/ }),
  ).toBeVisible();
});

test("I2: device editor follows the document layout and allows an audited QR change", async ({
  page,
}) => {
  await page.goto("/?role=ADMIN&gallery=1");
  await page.getByRole("button", { name: "Zařízení", exact: true }).click();
  await page
    .getByRole("button", { name: "Upravit zařízení HUNNING", exact: true })
    .click();
  await expect(page.getByLabel("QR kód", { exact: true })).toBeEditable();
  await page.getByLabel("QR kód", { exact: true }).fill("NOVY-STITEK");
  await expect(page.getByLabel("Důvod změny QR kódu *")).toBeVisible();
  await page.getByLabel("QR kód", { exact: true }).fill("VYS00001");
  await expect(page.getByLabel("Důvod změny QR kódu *")).toBeHidden();
  await expect(page.getByLabel("Kód *", { exact: true })).toBeHidden();
  await page.getByText("Další údaje zařízení", { exact: true }).click();
  await expect(page.getByLabel("Kód *", { exact: true })).toBeVisible();
  await page
    .getByLabel("Vložit odkaz na dokumentaci")
    .fill("http://docs.example.invalid/manual");
  await page.getByRole("button", { name: "Uložit", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("HTTPS");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page
      .getByRole("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth),
  ).toBe(true);
});
