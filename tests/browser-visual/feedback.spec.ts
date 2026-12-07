import {test,expect} from "@playwright/test";
for(const width of [1280,390]) {
 test(`I2 follow-up: task cancellation and unambiguous calendar frequency at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:950});await page.goto("/?role=ADMIN&gallery=1");
  await expect(page.locator(".tasks-table tbody")).toContainText("Každý den");
  await expect(page.locator(".tasks-table tbody")).not.toContainText("× den");
  await page.getByRole("button",{name:"Upravit kontrolu",exact:true}).first().click();
  await page.getByLabel("Název kontroly",{exact:true}).fill("Rozepsaná změna názvu");
  await page.keyboard.press("Escape");await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button",{name:"Pokračovat v úpravě"}).click();
  await expect(page.getByLabel("Název kontroly",{exact:true})).toHaveValue("Rozepsaná změna názvu");
  await page.getByRole("button",{name:"Zavřít",exact:true}).click();
  await page.getByRole("button",{name:"Zahodit změny a zavřít"}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
 });
 test(`I2 follow-up: historical READY submission preserves the day without editing at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:950});await page.goto("/?late=1");
  await page.getByRole("button",{name:"Odeslat dříve dokončené okruhy",exact:true}).click();
  const dialog=page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("Dříve dokončené okruhy");
  await expect(dialog).toContainText("Pozdní odeslání: provozní den zůstane 2026-11-18");
  await expect(dialog.getByLabel("Den dokončených okruhů")).toHaveValue("2026-11-18");
  await dialog.getByRole("checkbox",{name:"Včera dokončená hala"}).check();
  await expect(dialog.getByRole("button",{name:/Vyplnit|Znovu otevřít/})).toHaveCount(0);
  await dialog.getByRole("button",{name:"Definitivně odeslat inspekci"}).click();
  await expect(dialog).toContainText("Žádné vlastní dokončené okruhy připravené k odeslání.");
  expect(await page.evaluate(()=>JSON.parse(sessionStorage.getItem("fixture-late-submitted")!))).toEqual({businessDate:"2026-11-18",executions:[{id:"e-old",expectedVersion:3}]});
  await dialog.getByRole("button",{name:"Zavřít",exact:true}).click();
  await expect(page.locator(".business-date time")).toHaveAttribute("dateTime","2026-11-19");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}
