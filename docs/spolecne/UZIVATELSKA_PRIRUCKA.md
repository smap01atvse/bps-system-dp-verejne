# Uživatelská příručka

## Přihlášení a výběr provozu

Aplikace se otevírá v prohlížeči. Uživatel se přihlásí organizačním účtem Microsoft Entra ID. Dostupné agendy a BPS odpovídají jeho roli a členství v aplikaci. Administrátor spravuje uživatele a jejich oprávnění; samotné přihlášení nezakládá přístup k provozu.

## Technický pohled

1. V denním plánu se zobrazí dnešní okruhy přidělené přihlášenému uživateli ve vybrané BPS. Zobrazené počty rozlišují povinné, vyplněné a nevyplněné kontroly.
2. Otevře se okruh a zařízení a poté řádek konkrétní kontroly. Samostatný mezikrok Přehled okruhu není k vyplnění potřeba. U nově zahájených výkonů se zařízení ověří QR kódem; při nemožnosti použít kameru lze opsat štítek. Neplatný kód správné zařízení neodemkne. Starší již rozpracované výkony mohou mít původní pravidla I1.
3. V kontrolním formuláři se zvolí výsledek: Bez závady, Mírná závada, Závažná závada nebo INFO. U závady a INFO se vyplní vysvětlení podle validace formuláře. Měřené hodnoty se zadávají do příslušného pole; INFO dokumentuje důvod neprovedení, nikoli fyzickou kontrolu bez závady.
4. Podle potřeby se připojí fotografie. Referenční snímky a dokumentace zařízení pomáhají s orientací. Fotografie se ukládají při online spojení.
5. Uložený výsledek je konceptem do dokončení a odeslání. Povinné nevyplněné kontroly brání dokončení; nepovinné prázdné kontroly se nepovažují za automaticky splněné.
6. Vyplněné okruhy se vyberou přímo pod denním plánem a společně dokončí a odešlou do reportu. Více okruhů stejného dne může tvořit jeden report. Další lze odeslat samostatně. Dříve dokončené okruhy lze odeslat pod původním provozním datem prostřednictvím odpovídajícího výběru; nejde o doplňování starých rozpracovaných kontrol.

Motohodiny se zadávají jednou, v evidenci zůstává jediný autoritativní odečet. Oprava s důvodem nevynuluje historii. Po odeslání je původní výsledek zachován.

## Výpadek spojení

Před výpadkem musí být aplikace otevřená, uživatel přihlášený, výkon zahájený a zařízení ověřené. Rozpracovaný formulář lze obnovit z místního úložiště. Po návratu spojení je třeba dokončit synchronizaci. Dokud server nepotvrdí zápis, nelze jej vydávat za uložený report. Při konfliktu se znovu načte aktuální stav. Nové ověření QR, přihlášení a odesílání fotografií vyžadují online režim; místní kopie není záloha.

## Správa provozu

Podle role jsou dostupné záložky pro uživatele, BPS, lokace, zařízení, okruhy, přiřazení a definice kontrol. Kontrola má stabilní identitu a verzované parametry, frekvenci, povinnost a platnost. Změny účinné definice neovlivní již pořízené výsledky. Nepoužitou budoucí definici lze opravit podle pravidel účinnosti. Výjimka „Proveď zítra“ přesouvá dnešní nevyplněnou povinnost nebo přidává budoucí výskyt podle kalendářních pravidel; nepřepisuje historii.

## Hodnocení reportu a servis

Oprávněný hodnotitel otevře ve Správě provozu report a zvolí Zhodnotit report. Filtr Jen závady usnadňuje práci, přepínač Všechny kontroly zobrazí celý report. Pro jednotlivé kontroly lze upravit posouzený stav, způsob servisu (Nepotřebuje servis, Vlastní servis, Externí servis) a poznámku. Servis vyžaduje mírnou nebo závažnou závadu. Uložení zachovává původní výsledky a celý rozsah hodnocení.

V hlavním pohledu Servisní inspekce se zobrazují potvrzené závady vyžadující servis. Poznámka z hodnocení je předvyplněna v poli poznámky k opravě a lze ji doplnit. Výchozí volba Opraveno je Ne. Odeslání společné inspekce uloží všechny oprávněné položky: Ano uzavře případ, Ne ponechá závadu otevřenou a uchová pokus v historii. Operátor smí zapisovat jen mírné závady aktuálně přidělených okruhů; závažné může v tomto rozsahu číst. Vyšší role pracují v povolené BPS. Správní historie servisních inspekcí obsahuje souhrn opravených položek. Archivace kontrolního reportu je oddělená operace.

## Přehledy, export a sdělení

Vedoucí provozu, manažer a administrátor mohou zobrazit přehled odeslaných výsledků v rámci povolené BPS. Manažer a administrátor mohou vytvořit Excel, stáhnout jej nebo výslovně zařadit k odeslání na SharePoint. Souhrn zohledňuje vybraný filtr; nejde o procento všech plánovaných povinností. INFO není fyzicky provedenou kontrolou. Export zachovává původní i posouzený stav a parametry výběru.

Provozní sdělení jsou oddělena od závad a servisu. Vyšší role je podle oprávnění připravují, zveřejňují a archivují; operátor v technickém pohledu čte právě platná zveřejněná sdělení vybrané BPS. Archivovaná sdělení nejsou editovatelná.

## Oprávnění v kostce

| Agenda | Operátor | Vedoucí / technik / manažer | Administrátor |
|---|---|---|---|
| Vlastní kontrola | Ano | Ano, při přidělení | Ano, při přidělení |
| Hodnocení reportů | Ne | V povolené BPS | Globálně |
| Servis | Zápis mírných závad vlastních okruhů | Mírné i závažné v povolené BPS | Globálně |
| Přehledy I4 | Ne | Vedoucí a manažer | Ano |
| Export a SharePoint | Ne | Manažer | Ano |
| Provozní sdělení | Čtení | Správa v povolené BPS | Globálně |

Tabulka je přehled, nikoli úplná matice všech správních endpointů. Rozhoduje serverová autorizace a skutečné členství. Viz [bezpečnost](BEZPECNOST.md).

## Dokončení dne a dřívější okruhy

Po odeslání všech vlastních okruhů se zobrazí závěrečná karta 100 % s poděkováním. Pokud uživatel nemá přiřazené kontroly, zobrazí se odpovídající sdělení, že dnes není co vyplňovat. Dříve dokončené okruhy slouží výhradně k pozdnímu odeslání již dokončené práce: vybere se den, vlastní připravené okruhy a odeslání. Provozní den zůstává původní, čas odeslání určuje server. Z tohoto modálu se staré výsledky nedoplňují.

## Rozdíl mezi exporty

Detailní export nabízí jednotlivé výsledky pro další zpracování. Innogy export navíc uspořádá kontroly do denní matice se stavem, hodnotou a pracovníkem. Obě varianty obsahují podrobné záznamy a parametry výběru. Prázdná buňka sama o sobě nedokazuje nesplněnou povinnost; export zahrnuje odeslané výsledky podle filtru.

## Provozní sdělení krok za krokem

Ve Správě provozu se otevře záložka Provozní sdělení a zvolí Nové sdělení. Vyplní se nadpis, text, priorita a platnost v místním čase BPS. Pro zobrazení operátorům se zvolí stav Zveřejněno. Koncept zůstává ve správě. Archivace sdělení skryje z technického pohledu; archivovaný záznam se dále neupravuje. Při kontrole zobrazení je nutné vybrat stejnou BPS a oprávněný účet. Operátor vidí jen právě platné zveřejněné sdělení.
