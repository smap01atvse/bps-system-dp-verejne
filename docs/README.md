# Dokumentace BPS – konec iterace I1

Tento balíček popisuje stav aplikace na konci I1. Obsahuje dokončené přírůstky I1, jejich testování a návody pro toto vydání. Příslušná iterace probíhá v období **22. 6.–14. 7. 2026**; databázové schéma zahrnuje migrace **001–011**.

## Dokumentace po iteracích

| Iterace | Období | Obsah |
|---|---|---|
| [I1](iterace/I1/README.md) | 22. 6.–14. 7. 2026 | Evidence a provádění kontrol |

Každý přírůstek má vlastní cíl a rozsah, realizaci, ověření a zhodnocení. Pozdější funkce se uvádějí jen jako návazné požadavky, ne jako již dostupná součást aplikace.

## Společné návody pro I1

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
| [OpenAPI](openapi.json) | Rozhraní API odpovídající I1 |

Pro tuto větev se používá zdrojový kód, lockfile a migrace odpovídající I1.
