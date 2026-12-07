# Iterace a návaznost požadavků

Vývoj aplikace je rozdělen do čtyř funkčních přírůstků podle přizpůsobené metodiky MMSP. Harmonogram odpovídá příloze D diplomové práce. Průběžné technické a uživatelské testy probíhají v období dané iterace. Souhrn uvádí období průběžného testování, nikoli přesná data jednotlivých běhů. Datum migrace není datem provedení testu.

| Iterace | Období roku 2026 | Hlavní přírůstek | Nové migrace |
|---|---|---|---|
| I1 | 22. 6.–14. 7. | Evidence, přiřazování a provádění kontrol, základní přístup | 001–011: 23. 6.–9. 7. |
| I2 | 15. 7.–28. 7. | QR, fotografie, dokumentace a práce při výpadku | 012: 19. 7. |
| I3 | 29. 7.–14. 8. | Hodnocení reportů, závady, servisní inspekce a oznámení | 013: 3. 8. |
| I4 | 17. 8.–28. 8. | Přehledy, exporty, SharePoint a provozní sdělení | 014: 19. 8. |

Identifikátory migrací v jednotlivých přírůstcích respektují pořadí databázových změn. Úplný seznam je v [databázové příručce](spolecne/DATABAZE.md). Migrace neurčují přesný den přejímky ani termín každého testu.

Podrobnosti jednotlivých přírůstků: [I1](iterace/I1/README.md), [I2](iterace/I2/README.md), [I3](iterace/I3/README.md), [I4](iterace/I4/README.md).

## I1 – evidence a provádění kontrol

První přírůstek zavádí BPS, lokace, zařízení, okruhy a verze kontrol. Uživatelé mají role a přístup ke konkrétním stanicím. Časové přiřazení určuje vykonavatele denního okruhu. Výsledky lze uložit, dokončit a odeslat do reportu; motohodiny mají samostatnou evidenci a historii oprav. Migrace 001–011 postupně doplňují také ochranu historie, katalog a výjimky plánování.

Průběžné zkoušky ověřují základní pracovní postup i databázová omezení. Pilot upozorňuje na dohledatelnost odesílání, vysvětlení INFO, frekvence budoucích definic a dotykové ovládání. Přírůstek je přijat s výhradami pro pokračování I2. Připomínky se řeší v navazujícím vývoji a následné regresi.

## I2 – práce v provozu

Zařízení se odemyká aktuálním QR štítkem. Formulář podporuje fotografie, dokumentaci a místní uchování rozpracovaných dat. Synchronizace využívá stabilní identifikátor operace. Fotografie a nové ověření zařízení potřebují spojení; statický QR štítek není nezávislým důkazem fyzické přítomnosti.

Při pilotním ověření byla vyzkoušena práce s platným i neplatným QR kódem, zobrazení fotografie v reportu, otevření dokumentace, obnovení stránky a synchronizace bez duplicit. Připomínky se týkají čitelnosti snímků za šera a požadavku na provozní nástěnku. I2 je pilotně přijata pro pokračování.

## I3 – hodnocení a servis

Závada vzniká jako stav výsledku běžné kontroly, nikoli samostatným hlášením mimo obchůzku. Hodnotitel posuzuje report, rozhoduje o potřebě vlastního či externího servisu a zapisuje poznámku. Potvrzené závady vyžadující servis se zobrazují v samostatném hlavním pohledu. Odeslaná servisní inspekce uchovává stav jednotlivých položek. E-mailový worker obsluhuje události závažných potvrzených závad a servisních inspekcí.

Základní průchod hodnocením a servisem je ověřen. Po prvotním vysvětlení technik postup při opakování zvládá samostatně. Po odstranění chyby bylo doručování e-mailů znovu ověřeno. Opravy rozhraní sjednocují poznámku a přehled Opraveno celkem. Následující iterace rozšiřuje kontext zpráv a odkazy.

## I4 – přehledy a předání informací

Přehledy pracují s odeslanými reporty. Excel má detailní podobu a denní matici pro servisní listy Innogy. Export lze předat do nastavené složky SharePointu. Sdělení mají prioritu, dobu platnosti a stavy koncept, zveřejněno a archivováno. Servisní technik je může spravovat v povolené BPS stejně jako další oprávněné vyšší role.

Pilotní ověření potvrdilo vytvoření důležitého sdělení, jeho zobrazení operátorům a skrytí po archivaci, a to i po obnovení stránky. Přehledy a exporty vyzkoušel servisní technik s dočasně přidělenou aplikační rolí Manažer. Export uložený ve složce Servisní listy je stažen a otevřen v Excelu. E-maily fungují podle uživatelského potvrzení. I4 je uzavřena jako pilotní přírůstek s připomínkami k nalezení agendy a vysvětlení exportů. Vybíjení tabletu se eviduje jako provozní omezení. Další provoz se řídí návody k nasazení, údržbě a obnově databáze.

## Návaznost na požadavky

| Požadavky | Oblast implementace | Ověření |
|---|---|---|
| F1, F17 | Plánování a přiřazení: `tasks/`, `catalog.ts`, `executions/` | Unit a SQL testy plánu, přiřazení a výjimek |
| F2, F18 | Výsledky a historie: `executions/`, `inspections/` | Workflow, neměnnost, odeslání a UAT I1 |
| F8, F9, F12, F13 | Identita, role a správa: `auth.ts`, `admin.ts`, `policy.ts` | Autorizační testy a rozsah BPS |
| F19 | Motohodiny: `readings/` | Odečty, opravy a časová zóna |
| F3, F11, F15 | QR, offline, fotografie a dokumentace: `fieldwork/` | SQL, browser a pilot I2 |
| F4–F6, F10 | Hodnocení a servis: `service/` | SQL, browser a pilot I3 |
| F16 | Oznámení přes Graph | Adaptér, fronta a potvrzené doručení |
| F7, F14, NF5 | Export, sdělení a SharePoint: `reporting/` | SQL, browser, Excel a potvrzení cílové složky |
| NF1–NF4 | Použitelnost, spolehlivost, provoz a bezpečnost | Samostatné dílčí zkoušky; viz omezení v testování |

Označení požadavků vychází ze specifikace diplomové práce. Tabulka propojuje požadavky s implementací a příslušnými zkouškami. Analýza provozních dat je samostatný experiment, nikoli další aplikační iterace. Import historické databáze není součástí migrace 014.
