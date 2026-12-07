# I2 – testování

**Průběžné ověřování:** 15. 7.–28. 7. 2026

## Technické výsledky

Pro pilotní revizi je evidováno 66 API a 78 webových testů. Po opravě SQL prošel integrační test (1/1) i test aktualizace a návratu (upgrade/rollback). Předávaná verze I2 obsahuje 25 prohlížečových scénářů v šesti testovacích souborech. Původně evidovaný počet 28 nelze bez protokolu z historického běhu potvrdit. Údaj 25 vychází z kontroly zdrojového kódu, nikoli z nového běhu testů.

## Pracovní scénáře

| Scénář | Ověřený výsledek |
|---|---|
| Platný a neplatný QR | Aktuální štítek odemyká zařízení, nesprávný ne. |
| Kontrolní fotografie | Snímek lze pořídit, znovu otevřít a zobrazit v reportu. |
| Dokumentace | Odkaz se otevírá správně. |
| Výpadek a obnova stránky | Rozepsaná kontrola se zachová. |
| Synchronizace | Výsledek se po návratu spojení uloží bez duplicity. |
| Dokončení dne | Po odeslání se zobrazí závěrečná karta. |

Postup spuštění je ve [společném návodu testování](../../spolecne/TESTOVANI.md). Čísla označují revize daného přírůstku; společný návod popisuje spuštění aktuálního vydání. Pro reprodukci historické verze je potřeba její odpovídající zdrojový kód a závislosti.

[Průběžné výsledky](../../verification/prubezne-testovani.csv) · [Zpět na I2](README.md)
