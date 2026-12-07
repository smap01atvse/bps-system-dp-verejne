# Verze a časové zařazení

Dokumentace popisuje aktuální I4. Identifikátory databázových migrací odpovídají adresářům v `prisma/migrations`; období iterací vycházejí z harmonogramu diplomové práce. Průběžné testy jsou uvedeny u příslušných přírůstků a nová regresní ověření mají vlastní datum.

| Údaj | Příklad a význam |
|---|---|
| Datum v identifikátoru migrace | 19. 7. 2026 u změny 012 |
| Období iterace | I2 probíhá 15.–28. 7. 2026 |
| Opakovaná regrese | 6. 12. 2026: 30/30 prohlížečových testů |

Prvních osm číslic názvu migrace obsahuje datum a následující čtyři pořadí změny. Datum v identifikátoru není dokladem okamžiku vytvoření nebo aplikování SQL souboru. Přehled je v [PREHLED_ITERACI.md](../PREHLED_ITERACI.md) a [DATABAZE.md](DATABAZE.md).

Ke každému vydání se uchovává zdrojový kód, odpovídající dokumentace, migrační řada a výsledky testů. Větve či tagy I1–I4 mají obsahovat dokumentaci daného přírůstku. Aktuální I4 zahrnuje také funkce předchozích iterací.

Pracovní zápisy a starší surové protokoly zůstávají v původním archivu. Tato složka obsahuje jejich stručný souhrn a protokol nové regrese. Kontrolní součty umožňují rozlišit obsah jednotlivých verzí.

Při aktualizaci existující databáze se kontroluje úplná identita již aplikovaných migrací. Postup kontroly popisuje [databázová příručka](DATABAZE.md).
