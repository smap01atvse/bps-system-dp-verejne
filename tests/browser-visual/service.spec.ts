import {test,expect} from '@playwright/test';
test('I3 operator sees service cards, defaults to No, cannot write major and submits minor together',async({page})=>{
 await page.goto('/?role=OPERATOR&gallery=1');await page.getByRole('navigation',{name:'Pohled aplikace'}).getByRole('button',{name:'Servisní inspekce'}).click();
 const minor=page.locator('.inspection-card').filter({hasText:'Kontrola řemenu'}),major=page.locator('.inspection-card').filter({hasText:'Kontrola těsnosti'});
 await expect(minor.getByRole('radio',{name:'Ne',exact:true})).toBeChecked();await expect(major.getByRole('radio',{name:'Ano',exact:true})).toBeDisabled();await expect(minor).toContainText('Vlastní servis');await expect(major).toContainText('Externí servis');
 await minor.getByRole('radio',{name:'Ano',exact:true}).check();await page.getByRole('button',{name:'Odeslat inspekci',exact:true}).click();await expect(page.getByRole('status')).toContainText('Servisní inspekce byla odeslána');await expect(minor).toHaveCount(0);await expect(major).toHaveCount(1);
});
test('I3 manager can repair major and management history retains submitted inspection',async({page})=>{
 await page.goto('/?role=MANAGER&gallery=1');await page.getByRole('navigation',{name:'Pohled aplikace'}).getByRole('button',{name:'Servisní inspekce'}).click();
 const major=page.locator('.inspection-card').filter({hasText:'Kontrola těsnosti'});await major.getByRole('radio',{name:'Ano',exact:true}).check();await page.getByRole('button',{name:'Odeslat inspekci',exact:true}).click();await expect(page.getByRole('status')).toContainText('Servisní inspekce byla odeslána');
 await page.getByRole('button',{name:'Správa provozu',exact:true}).click();await page.getByRole('navigation',{name:'Správa provozu'}).getByRole('button',{name:'Servisní inspekce',exact:true}).click();await page.getByRole('button',{name:'Detail servisní inspekce'}).click();await expect(page.getByRole('dialog')).toContainText('Opraveno: Ano');
});
