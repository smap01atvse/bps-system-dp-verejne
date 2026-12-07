# I4 – realizace

## Přehledy a exporty

Přehled pracuje s odeslanými reporty a filtry BPS, období, zařízení, okruhu a původního stavu. Původní stav se nezaměňuje s posouzením hodnotitele. Počet dokumentovaných výsledků není procentem všech plánovaných povinností.

Detailní Excel obsahuje jednotlivé výsledky pro další zpracování. Innogy export přidává denní matici kontrol se stavem, hodnotou a pracovníkem. Obě podoby zachovávají detail a parametry výběru. Manažer a administrátor mohou export vytvořit, stáhnout a zařadit k přenosu.

## SharePoint

Neměnný export je uložen v SQL s kontrolním součtem. Po zvolení Odeslat na SharePoint jej worker přenese do nastavené knihovny a složky. Přenos má vlastní stav a historii pokusů. Dohodnutým cílem je složka Servisní listy; nastavení popisuje [příručka SharePointu](../../spolecne/integrace/SHAREPOINT.md).

## Provozní sdělení a e-maily

Sdělení má nadpis, text, prioritu, platnost a stav Koncept, Zveřejněno nebo Archivováno. Operátor vidí jen platná zveřejněná sdělení vybrané BPS. Archivace záznam skryje a zachová jeho historii. Technik má možnost sdělení spravovat v povoleném provozu.

E-maily obsahují BPS, místní čas, souhrn a odkaz na report či inspekci. Otevření odkazu podléhá běžnému přihlášení a oprávnění.

## Související zdrojové soubory

Backend je v `apps/api/src/reporting/`, web v `apps/web/src/features/reporting/`. SharePoint worker se spouští přes `reporting/dispatch.js`; jeho pravidelný běh nastavují jednotky v `deploy/ubuntu/`. Limity exportu a provozní nastavení popisuje [uživatelská příručka](../../spolecne/UZIVATELSKA_PRIRUCKA.md) a [nasazení](../../spolecne/NASAZENI.md).

## Migrace přírůstku

| Název | Datum |
|---|---|
| `202608190014_reporting_notices_sharepoint` | 2026-08-19 |

Při instalaci přírůstku se používá jeho kumulativní řada včetně předchozích změn. [Databázová příručka](../../spolecne/DATABAZE.md) uvádí úplné názvy a pravidla aktualizace.

[Zpět na I4](README.md)
