# Dokumentace BPS – konec iterace I2

Tento balíček popisuje stav aplikace na konci I2. Obsahuje dokončené přírůstky I1–I2, jejich testování a návody pro toto vydání. Příslušná iterace probíhá v období **15. 7.–28. 7. 2026**; databázové schéma zahrnuje migrace **001–012**.

## Dokumentace po iteracích

| Iterace | Období | Obsah |
|---|---|---|
| [I1](iterace/I1/README.md) | 22. 6.–14. 7. 2026 | Evidence a provádění kontrol |
| [I2](iterace/I2/README.md) | 15. 7.–28. 7. 2026 | QR, fotografie a práce při výpadku |

Každý přírůstek má vlastní cíl a rozsah, realizaci, ověření a zhodnocení. Pozdější funkce se uvádějí jen jako návazné požadavky, ne jako již dostupná součást aplikace.

## Společné návody pro I2

| Dokument | K čemu slouží |
|---|---|
| [Společné příručky](spolecne/README.md) | Rozcestník technické a uživatelské dokumentace |
| [Vývoj](spolecne/VYVOJ.md) | Dev Container, SQL a první spuštění |
| [Uživatelská příručka](spolecne/UZIVATELSKA_PRIRUCKA.md) | Každodenní práce s funkcemi tohoto vydání |
| [Testování](spolecne/TESTOVANI.md) | Spuštění testů a souhrn výsledků |
| [Databáze](spolecne/DATABAZE.md) | Model, migrace a aktualizace schématu |
| [Nasazení](spolecne/NASAZENI.md) | Provoz na Ubuntu a údržba |
| [Výsledky](verification/README.md) | Přehled ověření a kontrolní součty |
| [Uživatelské zkoušky](acceptance/README.md) | Pracovní scénáře a připomínky |
| [OpenAPI](openapi.json) | Rozhraní API odpovídající I2 |

Pro tuto větev se používá zdrojový kód, lockfile a migrace odpovídající I2. Dokumentaci pozdějšího vydání není potřeba přidávat. Datování migrací vychází z dodané řady názvů, průběžné testy jsou zařazeny do období příslušných iterací.
