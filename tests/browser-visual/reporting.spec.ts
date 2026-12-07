import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
async function capture(page: import('@playwright/test').Page, name: string) { await mkdir('test-results/visual', { recursive: true }); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `test-results/visual/${name}.png`, fullPage: true }); }
test('I4 technician publishes notice and sees it in technical view', async ({ page }) => {
    await page.goto('/?role=TECHNICIAN&gallery=1');
    await page.getByRole('button', { name: 'Provozní sdělení', exact: true }).click();
    await page.getByRole('button', { name: 'Nové sdělení' }).click();
    await page.getByLabel('Nadpis', { exact: true }).fill('Pozor na řemen');
    await page.getByLabel('Sdělení', { exact: true }).fill('Při obchůzce zkontrolujte neobvyklý zvuk.');
    await page.getByRole('dialog').getByRole('combobox', { name: 'Stav', exact: true }).selectOption('PUBLISHED');
    await page.getByRole('button', { name: 'Uložit sdělení' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('Pozor na řemen')).toBeVisible();
    await capture(page, 'i4-notice-management');
    await page.getByRole('button', { name: 'Technický pohled', exact: true }).click();
    await expect(page.getByText('Pozor na řemen')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Upravit sdělení' })).toHaveCount(0);
});
test('I4 manager exports and queues a file with visible transfer state', async ({ page }) => {
    await page.goto('/?role=MANAGER&gallery=1');
    await page.getByRole('button', { name: 'Přehledy a exporty', exact: true }).click();
    await expect(page.getByText('Dokumentované výsledky')).toBeVisible();
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Servisní list pro Innogy (.xlsx)' }).click();
    expect((await downloaded).suggestedFilename()).toBe('BPS-ukazka.xlsx');
    await page.getByRole('button', { name: 'Odeslat na SharePoint', exact: true }).click();
    await expect(page.getByText('Čeká na přenos')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Odeslat na SharePoint', exact: true })).toBeDisabled();
    await capture(page, 'i4-reporting-desktop');
});
test('I4 summary and notices fit tablet and mobile widths; supervisor cannot export', async ({ page }) => {
    for (const width of [1024, 768, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/?role=SUPERVISOR&gallery=1');
        await page.getByRole('button', { name: 'Přehledy a exporty', exact: true }).click();
        await expect(page.getByText('Dokumentované výsledky')).toBeVisible();
        await expect(page.getByRole('button', { name: /Innogy/ })).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await capture(page, `i4-reporting-${width}`);
    }
});
