# I4 – testování

**Průběžné ověřování:** 17. 8.–28. 8. 2026

## Technické výsledky

Revize I4 obsahuje 83 API, 102 webových a 6 provozních testů. Po opravě testovací podmínky prošel SQL integrační test (1/1), opakované nasazení migrací i test upgrade/rollback do migrace 014.

## Pracovní scénáře

Přehledy a exporty ověřoval servisní technik s dočasně přidělenou aplikační rolí Manažer (`MANAGER`). Pracovník, který tuto roli běžně zastává, neměl na testování čas.

| Scénář | Ověřený výsledek |
|---|---|
| Přehledy | Výběr a zobrazení výsledků fungují. |
| Excel | Export lze vytvořit a otevřít. |
| SharePoint | Soubor je ve složce Servisní listy, lze jej stáhnout a otevřít v Excelu. |
| Důležité sdělení | Technik jej vytvoří a operátoři je vidí. |
| Archivace | Sdělení zmizí i po obnovení stránky. |
| E-mail | Doručování funguje. |

## Pozdější regrese rozhraní

Dne 6. 12. 2026 prošlo všech **30/30** prohlížečových scénářů aktualizované I4 a kontrola typů frontendu. Jde o samostatné ověření po skončení srpnového průběžného testování. [Přehled ověření](../../verification/README.md).

Postup spuštění je ve [společném návodu testování](../../spolecne/TESTOVANI.md). Čísla označují revize daného přírůstku; společný návod popisuje spuštění aktuálního vydání. Pro reprodukci historické verze je potřeba její odpovídající zdrojový kód a závislosti.

[Průběžné výsledky](../../verification/prubezne-testovani.csv) · [Zpět na I4](README.md)
