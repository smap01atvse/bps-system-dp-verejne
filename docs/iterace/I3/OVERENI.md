# I3 – testování

**Průběžné ověřování:** 29. 7.–14. 8. 2026

## Technické výsledky

Servisní revize obsahuje 75 API, 95 webových a 6 provozních testů: po úpravách 76 API, 97 webových a 6 provozních. Jde o výsledky dvou revizí, které se nesčítají.

## Pracovní scénáře

| Scénář | Ověřený výsledek |
|---|---|
| Hodnocení reportu | Filtry, změna posouzení, servis a poznámka fungují. |
| Potvrzené závady | Zvolený servis vytvoří příslušnou položku. |
| Oprávnění operátora | Zápis oprav se omezuje na mírné závady přidělených okruhů. |
| Odeslání inspekce | Položky a výsledek Ano/Ne se uchovají v historii. |
| E-mail | Po opravě se oznámení doručuje do skutečné schránky. |
| Opakování postupu | Technik jej po vysvětlení zopakuje samostatně. |

Postup spuštění je ve [společném návodu testování](../../spolecne/TESTOVANI.md). Čísla označují revize daného přírůstku; společný návod popisuje spuštění aktuálního vydání. Pro reprodukci historické verze je potřeba její odpovídající zdrojový kód a závislosti.

[Průběžné výsledky](../../verification/prubezne-testovani.csv) · [Zpět na I3](README.md)
