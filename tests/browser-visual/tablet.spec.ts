import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const evidence = resolve(import.meta.dirname, "../../test-results/visual");
test("tablet landscape: conscious outcome, INFO, save, clear confirmation, complete/reopen and original history", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");
  await page.getByRole("button", { name: "Denní plán", exact: true }).click();
  await page.getByRole("button", { name: "Přehled okruhu" }).click();
  await page.getByRole("button", { name: "Vyplnit kontrolu" }).click();
  await expect(
    page.getByRole("radio", { name: "Bez závady" }),
  ).not.toBeChecked();
  await expect(
    page.getByRole("button", { name: "Uložit koncept výsledku" }),
  ).toBeDisabled();
  await page.getByRole("radio", { name: "Informace", exact: true }).check();
  await page
    .getByLabel("Komentář (povinný)")
    .fill("Stroj je odstavený — kontrolu nelze fyzicky provést.");
  await mkdir(evidence, { recursive: true });
  await page.screenshot({
    path: resolve(evidence, "tablet-form.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Uložit koncept výsledku" }).click();
  await expect(
    page.getByRole("button", { name: "Dokončit okruh" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Zavřít", exact: true }).click();
  await expect(page.locator(".plan-complete")).toContainText("100 %");
  await expect(page.locator(".plan-complete")).toContainText("Vyberte níže okruhy");
  await page.screenshot({ path: resolve(evidence, "tablet-complete-info.png"), fullPage: true });
  await page.getByRole("button", { name: "Přehled okruhu" }).click();
  await page.getByRole("button", { name: "Upravit výsledek" }).click();
  await page.getByRole("button", { name: "Vymazat uložený koncept" }).click();
  await page
    .getByRole("button", { name: "Potvrdit vymazání výsledku" })
    .click();
  await expect(
    page.getByRole("button", { name: "Dokončit okruh" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Vyplnit kontrolu" }).click();
  await page.getByRole("radio", { name: "Mírná závada" }).check();
  await page.getByLabel("Komentář (povinný)").fill("Drobné prosakování spoje");
  await page.getByRole("button", { name: "Uložit koncept výsledku" }).click();
  await page.getByRole("button", { name: "Dokončit okruh" }).click();
  await page.getByRole("button", { name: "Znovu otevřít okruh" }).click();
  await expect(
    page.getByRole("button", { name: "Dokončit okruh" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Zavřít", exact: true }).click();
  await page
    .getByRole("button", { name: "Historie kontrol", exact: true })
    .click();
  await page.getByRole("button", { name: "Detail inspekce" }).click();
  await expect(page.getByText("Drobné prosakování spoje")).toBeVisible();
  await page.screenshot({
    path: resolve(evidence, "tablet-history.png"),
    fullPage: true,
  });
});
test("tablet portrait: readable navigation, no horizontal page overflow, 44px touch controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/");
  await page.getByRole("button", { name: "Denní plán", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Denní plán kontrol" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await mkdir(evidence, { recursive: true });
  await page.screenshot({ path: resolve(evidence, "tablet-portrait.png"), fullPage: true });
  await page.getByRole("button", { name: "Přehled okruhu" }).click();
  await page.getByRole("button", { name: "Vyplnit kontrolu" }).click();
  const bounds = await page
    .getByRole("button", { name: "Uložit koncept výsledku" })
    .boundingBox();
  expect(bounds!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({
    path: resolve(evidence, "tablet-portrait-form.png"),
    fullPage: true,
  });
});

test("task row opens its own form without an intermediate list and asks before discarding", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");
  await page
    .getByRole("button", { name: /HUNNING – Kontrola hladiny/ })
    .click();
  await expect(
    page.getByRole("radio", { name: "Bez závady" }),
  ).not.toBeChecked();
  await page.getByRole("radio", { name: "Informace", exact: true }).check();
  await page.getByLabel("Komentář (povinný)").fill("Rozepsaný komentář");
  await page.getByRole("button", { name: "Zavřít", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "Pokračovat v úpravě" }).click();
  await expect(page.getByLabel("Komentář (povinný)")).toHaveValue(
    "Rozepsaný komentář",
  );
  await page.getByRole("button", { name: "Uložit koncept výsledku" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("operations navigation is independent from the technical view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?role=ADMIN");
  await page.getByRole("button", { name: "Zařízení", exact: true }).click();
  await page
    .getByRole("button", { name: "Technický pohled", exact: true })
    .click();
  await expect(
    page.getByRole("navigation", { name: "Správa provozu", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Správa provozu", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Zařízení", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("navigation", { name: "Pohled aplikace" }).getByRole("button", { name: "Servisní inspekce", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Poznámky", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Seznam kontrol", exact: true })
    .click();
  await expect(
    page.getByRole("cell", { name: /HUNNING – Kontrola hladiny/ }),
  ).toBeVisible();
  await page.screenshot({
    path: resolve(evidence, "operations-landscape.png"),
    fullPage: true,
  });
});
