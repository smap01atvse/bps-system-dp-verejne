import {test,expect} from "@playwright/test";
for (const width of [1024,768,390]) {
 test(`pilot feedback: direct completion/submission and no submitted tasks after polling at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1000});
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button',{name:/HUNNING – Kontrola hladiny/}).click();
  await page.getByRole('radio',{name:'Informace',exact:true}).check();
  const explanation=page.locator('.info-explanation');
  await expect(explanation).not.toHaveAttribute('open');
  await explanation.getByText('Co znamená INFO?').click();
  await expect(explanation).toHaveAttribute('open','');
  await page.getByLabel('Komentář (povinný)').fill('Zařízení odstaveno');
  await page.getByRole('button',{name:'Uložit koncept výsledku'}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('checkbox',{name:'Příjmová hala Vyškov'}).check();
  await page.getByRole('button',{name:'Dokončit a odeslat inspekci'}).click();
  await expect(page.getByText('Inspekce byla odeslána. Najdete ji v Historii kontrol.',{exact:true})).toBeVisible();
  await expect(page.locator('.plan-group')).toHaveCount(0);
  const body=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fixture-current-submitted')!));
  expect(body).toEqual({businessDate:'2026-11-19',executions:[{id:'e1',expectedVersion:3}]});
  await page.clock.fastForward(61000);
  await expect(page.locator('.plan-group')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
 test(`pilot feedback: separated pagination touch targets at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1000});await page.goto('/?role=ADMIN&gallery=1');
  const controls=page.locator('.pagination').first().getByRole('button');await expect(controls).toHaveCount(4);
  const boxes=await Promise.all([0,1,2,3].map(i=>controls.nth(i).boundingBox()));
  for(const box of boxes){expect(box!.width).toBeGreaterThanOrEqual(48);expect(box!.height).toBeGreaterThanOrEqual(48);}
  expect(boxes[1]!.x-(boxes[0]!.x+boxes[0]!.width)).toBeGreaterThanOrEqual(8);
 });
}
