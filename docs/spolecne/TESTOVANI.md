# Testování

Testování probíhá průběžně v každé iteraci. Automatizované zkoušky ověřují aplikační pravidla, databázovou integritu a ovládání webu. Uživatelské scénáře doplňují kontrolu pracovních postupů v provozu, včetně skutečného doručení e-mailů a přenosu exportů do SharePointu.

## Výsledky iterací

| Iterace a období 2026 | Automatizované ověření | Uživatelské ověření |
|---|---|---|
| I1, 22. 6.–14. 7. | Závěrečná zaznamenaná revize: 49 API, 26 webových a 6 provozních testů. SQL integrace a upgrade prošly. | Evidence, vyplnění a odeslání kontrol fungují. Připomínky k ovládání jsou zapracovány v navazujících úpravách. |
| I2, 15. 7.–28. 7. | Evidováno 66 API a 78 webových testů. Předávaná I2 obsahuje 25 prohlížečových scénářů (počet podle zdrojového kódu, nikoli nový výsledek běhu; viz [ověření I2](../iterace/I2/OVERENI.md)). Po opravě SQL prošla integrace 1/1 a upgrade/rollback. | Ověřeny QR, fotografie, dokumentace a offline obnova se synchronizací bez duplicity. |
| I3, 29. 7.–14. 8. | Servisní revize: 75 API, 95 webových a 6 provozních testů; po úpravách 76 API, 97 webových a 6 provozních. | Hodnocení reportů a servisní inspekce fungují. Technik postup po vysvětlení zopakuje samostatně. Po opravě fungují také e-maily. |
| I4, 17. 8.–28. 8. | 83 API, 102 webových a 6 provozních testů. Po opravě testovací aserce prošla SQL integrace 1/1, opakovaný deploy a upgrade/rollback do 014. | Ověřeny přehledy, Excel, sdělení a archivace, e-maily a skutečné uložení exportu do SharePointu. |

Evidované výsledky patří jednotlivým revizím. Počet prohlížečových scénářů I2 se vztahuje k předávaným zdrojům. Období odpovídají průběžnému testování iterací; přesné dny historických běhů se v tomto přehledu nerozepisují. Připomínky z pilotu a jejich řešení shrnuje [uživatelské ověření](../acceptance/README.md).

## Závěrečná regrese rozhraní

Nad upravenými obrazovkami I4 proběhla 6. 12. 2026 opakovaná prohlížečová zkouška: **30 z 30 scénářů prošlo** za 20,1 s. Prošla také kontrola typů frontendu. Testy ověřují QR, fotografie, offline synchronizaci, přímé odeslání, servis, sdělení a exporty. Byly přizpůsobeny aktuální navigaci a vstupu do formuláře přes řádek kontroly.

Prohlížečová sada používá syntetická data. Skutečné e-maily, SharePoint a provozní průchody jsou ověřeny uživatelskými scénáři. SQL integrace má vlastní sadu. Tyto výsledky se vzájemně doplňují.

Podklady: [přehled průběžného testování](../verification/prubezne-testovani.csv).

## Příprava a běžné testy

V kořeni projektu s Node 24:

```bash
npm ci
npm run db:generate
npm run typecheck
npm run lint
npm test
npm run build
npm run test:operations
npm run db:validate
```

Generování Prisma klienta je nutné po čisté instalaci závislostí. Neprovádí migraci ani mazání dat. Při změně API se navíc spustí `npm run api:generate`; změny kontraktu a klienta se uloží společně se zdroji. Uvedené příkazy jsou návodem k novému běhu, nikoli tvrzením, že byly všechny opakovány při úpravě dokumentace.

## Grafické a prohlížečové testy

Uvnitř devcontaineru jako uživatel `node`, bez sudo:

```bash
npx playwright install chromium
npm run test:browser
```

Chromium se instaluje do prostředí, v němž testy běží. Instalace na hostitelském Ubuntu nebo pod rootem v jiném domovském adresáři nenahradí instalaci pro uživatele `node`. Po vytvoření nového kontejneru může být nutné stažení opakovat. Testovací server na portu 5190 se spouští automaticky; databáze ani `npm run dev` se pro tuto sadu nespouštějí.

Pokud chybí systémové knihovny nebo sudo uvnitř kontejneru nepřijme heslo, v terminálu hostitelského Ubuntu se spustí:

```bash
docker exec -u root -w /workspace bps-i4-development-app-1   node node_modules/playwright/cli.js install-deps chromium
```

Název musí odpovídat běžícímu kontejneru z `docker ps`. Příkaz instaluje knihovny do kontejneru, nikoli na hostitele. `install-deps` nestahuje prohlížeč. Po jeho úspěšném dokončení se uvnitř devcontaineru nejprve ověří jeden scénář:

```bash
npm run test:browser -- tablet.spec.ts --grep "tablet portrait"
```

Poté se spustí celá sada. Pro ladění v prostředí s dostupným grafickým displejem lze přidat `--headed` nebo `--ui`; běžný devcontainer grafický displej automaticky neposkytuje. Proměnná `PLAYWRIGHT_CHROMIUM_PATH` umožňuje použít konkrétní kompatibilní binární soubor, standardní instalace ji nepotřebuje.

Snímky se ukládají do `test-results/visual/`. Výchozí JSON výstup je `docs/verification/ui-kuricova/browser-results.json`. Pro nový samostatný protokol lze nastavit `BPS_BROWSER_REPORT` na absolutní cestu. Testy kontrolují vybrané vlastnosti rozložení, barvy a ovládání; úplná shoda s grafickou předlohou vyžaduje také porovnání snímků. Nová provozní nástěnka nemá samostatnou původní předlohu.

## Izolovaná SQL integrace

`.env.test` musí směřovat výhradně na smazatelnou `bps_test`. Skript ověří název DB a pak ji resetuje. Nesmí se použít pro `bps_dev`, produkční ani obnovenou provozní databázi.

```bash
set -o pipefail
env -u DATABASE_URL BPS_INTEGRATION_CONFIRM=fresh-isolated-db   node --env-file=.env.test ./scripts/test-isolated-sql.mjs   2>&1 | tee I4-sql-test.log
```

Skript provádí čisté migrace, opakovaný deploy, integraci a upgrade/rollback. Upgrade test vytváří další dočasnou databázi `bps_upgrade_test_*`; připojení proto potřebuje oprávnění k jejímu vytvoření na vyhrazeném testovacím serveru. Skript `scripts/test-upgrade.mjs` musí používat úplné identifikátory migrací 001–014 podle adresářů daného zdroje. Podrobnosti viz [DATABAZE.md](DATABAZE.md).

SQL testy ověřují skutečná omezení, souběh, bootstrap, autorizaci, odečty, neměnnost, QR/synchronizaci, servis a reporting. Test obnovy provozní DB ze zálohy nenahrazují.

## Výsledek funkčního ověření

| Oblast | Výsledek |
|---|---|
| Denní kontroly, výsledky a reporty | Ověřeno – fungují |
| QR, fotografie a dokumentace | Ověřeno – fungují |
| Offline obnova a synchronizace | Ověřeno – bez duplicit |
| Hodnocení reportů a servisní inspekce | Ověřeno – fungují |
| E-mailová oznámení | Doručování do skutečných schránek ověřeno |
| Přehledy a Excel exporty | Vytvoření a otevření souborů ověřeno |
| SharePoint | Soubor uložen v cílové složce, stažen a otevřen v Excelu |
| Provozní sdělení | Zveřejnění a archivace ověřeny i po obnovení stránky |
| SQL integrace a upgrade/rollback | Prošly |
| Regrese upraveného rozhraní | 30/30 scénářů prošlo |

Výsledky potvrzují funkčnost ověřovaných pracovních postupů a přijetí čtvrtého pilotního přírůstku. Zjištěné připomínky k dohledatelnosti agend, vysvětlení exportů a podmínkám používání tabletu jsou zachyceny v uživatelském vyhodnocení. Pro další zkoušky je připravena [šablona protokolu](../acceptance/PROTOKOL.md). Pravidelnou provozní údržbu a postup obnovy popisují [NASAZENI.md](NASAZENI.md) a [OBNOVA.md](OBNOVA.md).
