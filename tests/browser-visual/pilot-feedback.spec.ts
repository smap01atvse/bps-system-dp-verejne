import {test,expect} from "@playwright/test";
test("pilot feedback: visible account, BPS reading time and original QR asset on rugged tablet",async({page})=>{
 await page.setViewportSize({width:1280,height:800});
 await page.goto('/?role=ADMIN&gallery=1');
 await expect(page.getByLabel('Přihlášený uživatel')).toContainText('Testovací operátor');
 await expect(page.getByLabel('Přihlášený uživatel')).toContainText('Administrátor');
 await page.getByRole('button',{name:'Odečty motohodin',exact:true}).click();
 const localTime = await page.evaluate(() => new Date('2026-11-21T07:15:00Z').toLocaleString('cs-CZ', {timeZone: 'Europe/Prague'}));
 await expect(page.getByRole('cell', {name: localTime, exact: true})).toBeVisible();
 await expect(page.getByText('12540.5 h',{exact:true}).first()).toBeVisible();
 await page.goto('/?i2=1');
 const icon=page.locator('.plan-scan-button img.qr-scan-icon');
 await expect(icon).toHaveAttribute('src','/icons/qr_skenovat_grey-DIlUEVxX.svg');
 await expect.poll(() => icon.evaluate((el)=>(el as HTMLImageElement).naturalWidth>0)).toBe(true);
 await page.setViewportSize({width:390,height:844});
 await expect(page.getByLabel('Přihlášený uživatel')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
