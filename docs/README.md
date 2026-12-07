# Dokumentace systému kontrol BPS

Dokumentace sleduje čtyři funkční iterace vývoje. U každé je popsán cíl, realizace, testování, zpětná vazba a výsledek. Společné návody pro aktuální verzi I4 jsou odděleny, aby se neopakovaly u každého přírůstku.

## Jednotlivé iterace

| Iterace | Období roku 2026 | Obsah | Migrace přírůstku |
|---|---|---|---|
| [I1](iterace/I1/README.md) | 22. 6.–14. 7. | Evidence, přiřazení a provádění kontrol | 001–011 |
| [I2](iterace/I2/README.md) | 15. 7.–28. 7. | QR, fotografie, dokumentace a offline režim | 012 |
| [I3](iterace/I3/README.md) | 29. 7.–14. 8. | Hodnocení reportů, závady, servis a e-maily | 013 |
| [I4](iterace/I4/README.md) | 17. 8.–28. 8. | Přehledy, Excel, SharePoint a provozní sdělení | 014 |

Každý adresář obsahuje `CIL_A_ROZSAH.md`, `REALIZACE.md`, `OVERENI.md` a `ZHODNOCENI.md`. [Souhrnný přehled](PREHLED_ITERACI.md) propojuje iterace s požadavky diplomové práce.

## Společné příručky a výsledky

- [Společná dokumentace](spolecne/README.md): architektura, databáze, vývoj, nasazení, integrace a uživatelská příručka aktuální I4.
- [Výsledky testů](verification/README.md): průběžné výsledky a samostatná regrese 30/30 ze 6. 12. 2026.
- [Uživatelské scénáře](acceptance/README.md): souhrn uživatelských scénářů a šablona nového protokolu.
- [OpenAPI](openapi.json): kontrakt současného HTTP API.

Funkční scénáře jsou úspěšně ověřeny včetně e-mailů, skutečného SharePointu a archivace sdělení. Historické připomínky a jejich řešení zůstávají u příslušných přírůstků. Přehled migrací odpovídá dodaným adresářům; průběžné testy jsou uvedeny v obdobích iterací. Závěrečné regresní testování proběhlo 6. prosince 2026.

## Závěrečné ověření a měření

- [Akceptační scénáře 2.–5. 12. 2026](acceptance/UAT_scenare.md).
- [Ověření skutečného nasazení 6. 12. 2026](deployment/overeni-nasazeni-2026-12-06.md).
- [Výkonnostní testy a postup opakování](performance/README.md).
- [Analytický experiment](../analytics/README.md) a [předání elektronické přílohy](PREDANI.md).
