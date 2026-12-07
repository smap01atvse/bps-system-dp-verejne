import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const evidence = resolve(import.meta.dirname, "../../test-results/visual");
async function capture(page: import("@playwright/test").Page, name: string) {
  await mkdir(evidence, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(evidence, `${name}.png`), fullPage: true });
}
test("catalog filters, real task history and tomorrow confirmation stay usable", async ({page}) => {
  await page.goto("/?role=ADMIN&gallery=1");
  const search = page.getByRole("searchbox", {name:"Název nebo QR kód"});
  await search.fill("VYS00002");
  await expect(page.locator(".tasks-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".tasks-table tbody tr")).toContainText("WAP Kärcher");
  await page.getByRole("button", {name:"Historie kontroly",exact:true}).click();
  await expect(page.locator(".task-history-table tbody tr")).toContainText("WAP Kärcher");
  await page.getByRole("button", {name:"Zavřít",exact:true}).click();
  await search.fill("");
  await page.getByRole("combobox", {name:"Povinnost",exact:true}).selectOption("optional");
  await expect(page.locator(".tasks-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".tasks-table tbody tr")).toContainText("Koncový sklad – Kontrola hladiny");
  await page.getByRole("combobox", {name:"Povinnost",exact:true}).selectOption("");
  await expect(page.locator(".tasks-table tbody tr")).toHaveCount(7);
  await page.getByRole("button", {name:"Provést zítra",exact:true}).first().click();
  await expect(page.getByRole("dialog")).toContainText("Pravidelný kalendář zůstane zachován");
  await page.getByRole("button", {name:"Naplánovat na zítra",exact:true}).click();
  await expect(page.getByRole("status")).toContainText("Kontrola byla přesunuta");
  await expect(page.getByRole("button", {name:"Provést zítra",exact:true}).first()).toBeDisabled();
  await page.getByRole("button", {name:"Reporty",exact:true}).click();
  await expect(page.locator(".reports-table tbody")).toContainText("operator@example.invalid");
  await noOverflow(page);
});
async function noOverflow(page: import("@playwright/test").Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator("[role=alert]").count()).toBe(0);
  await expect.poll(() => page.locator("img").evaluateAll(images => images.every(i => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
}
test("all I1 administration pages render without page overflow on desktop, tablet and mobile", async ({page}) => {
  test.setTimeout(90000);
  await mkdir(evidence,{recursive:true});
  for (const width of [1280,1024,768,390]) {
    await page.setViewportSize({width,height:width===768?1024:900});
    await page.goto("/?role=ADMIN&gallery=1");
    await page.getByRole("cell",{name:/HUNNING – Kontrola hladiny/}).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await noOverflow(page);
    await expect(page.getByRole("button",{name:"Přehled plánu",exact:true})).toHaveCount(0);
    await expect(page.locator(".tasks-table tbody tr")).toHaveCount(7);
    await capture(page, `gallery-tasks-${width}`);
    for(const [name, slug] of [["Reporty", "reports"],["Okruhy úkolů", "task-groups"],["Zařízení", "devices"]] as const){
      await page.getByRole("button",{name,exact:true}).click();
      await expect(page.locator(".panel")).toHaveAttribute("aria-busy","false");
      await noOverflow(page);
      await capture(page, `gallery-${slug}-${width}`);
      if (slug === "reports") {
        await page.getByRole("button", {name:"Detail inspekce", exact:true}).click();
        await expect(page.getByRole("dialog")).toContainText("Zařízení odstaveno.");
        await capture(page, `gallery-report-detail-${width}`);
        await page.getByRole("button", {name:"Zavřít", exact:true}).click();
      }
    }
    for(const key of ["users","readings","plants","locations","audit"]){
      await page.getByRole("button",{name:({users:"Správa uživatelů",readings:"Odečty motohodin",plants:"Bioplynové stanice",locations:"Lokality",audit:"Audit změn"})[key],exact:true}).click();
      await expect(page.locator(".panel")).toHaveAttribute("aria-busy","false");
      if(key==="readings") await page.getByText("12540.5 h").first().waitFor();
      await noOverflow(page);
      await capture(page, `gallery-${key}-${width}`);
    }
    await page.getByRole("button",{name:"Technický pohled",exact:true}).click();
    await expect(page.locator(".business-date time")).toBeVisible();
    await expect(page.getByRole("button",{name:/HUNNING – Kontrola hladiny/})).toBeVisible();
    await noOverflow(page);
    await capture(page, `gallery-technical-${width}`);
    await page.getByRole("button",{name:/HUNNING – Kontrola hladiny/}).click();
    await expect(page.getByRole("radio",{name:"Bez závady",exact:true})).not.toBeChecked();
    await capture(page, `gallery-control-form-${width}`);
    await page.locator(".inline-task-history > summary").click();
    await expect(page.locator(".task-history-table tbody tr")).toContainText("HUNNING – Kontrola hladiny");
    await noOverflow(page);
    await capture(page, `gallery-control-history-${width}`);
  }
});
test("actual task form uses the supplied state colours, loaded Montserrat and unselected outcomes",async({page})=>{
  await page.setViewportSize({width:768,height:1024});
  await page.goto("/?gallery=1");
  await page.getByRole("button",{name:/HUNNING – Kontrola hladiny/}).click();
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.fonts.check('16px Montserrat','Kontrola příjmové haly'))).toBe(true);
  for(const [name,color] of [["Bez závady","rgb(78, 173, 51)"],["Mírná závada","rgb(0, 66, 131)"],["Závažná závada","rgb(173, 4, 67)"],["Informace","rgb(121, 121, 121)"]]) {
    const radio=page.getByRole("radio",{name,exact:true});
    await expect(radio).not.toBeChecked();
    await expect(radio).toHaveCSS("background-color",color!);
  }
  await expect(page.getByRole("button",{name:"Uložit koncept výsledku"})).toBeDisabled();
  await noOverflow(page);
  await mkdir(evidence,{recursive:true});
  await page.screenshot({path:resolve(evidence,"gallery-task-form-768.png"),fullPage:true});
});
