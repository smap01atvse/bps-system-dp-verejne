# Uživatelské ověření

Pilotní scénáře ověřují, zda pracovníci zvládnou běžné úlohy v provozu. Záznamy zachycují průběh scénářů, potřebnou pomoc, připomínky a opakované provedení po vysvětlení nebo opravě.

| Iterace | Průběžné testování v roce 2026 | Výsledek a připomínky |
|---|---|---|
| I1 | 22. 6.–14. 7. | Kontroly lze odeslat. Připomínky k dohledatelnosti odeslání, formulářům, frekvencím a dotykovým tlačítkům. Uzavření s výhradami pro pokračování. |
| I2 | 15. 7.–28. 7. | Platný QR odemyká zařízení, neplatný ne. Fotografie je dostupná v reportu, dokumentace se otevírá. Obnova stránky a synchronizace bez duplicity potvrzeny. Pilotní přijetí; výhrada ke kvalitě snímků za šera, podnět k nástěnce. |
| I3 | 29. 7.–14. 8. | Hodnocení reportu a servis fungují. Při prvním provedení servisní inspekce je potřeba vysvětlení, při opakování již technik postupuje samostatně. Po opravě bylo doručování e-mailů znovu ověřeno. |
| I4 | 17. 8.–28. 8. | Technik vytvoří důležité sdělení; archivované sdělení zmizí i po obnovení. Přehledy a Excel ověřil servisní technik s dočasně přidělenou rolí Manažer; soubor je ve skutečném SharePointu a lze jej otevřít. E-maily potvrzeny. Pilotní přírůstek je přijat s připomínkami. |

## Zjištění důležitá pro další provoz

Technik při hledání provozních sdělení správně zvolí Správu provozu, ale přibližně minutu prochází její záložky. Po nalezení agendy vytváří důležité sdělení rychle. Vhodné je zvýšit dohledatelnost agendy a stručně vysvětlit způsob předání sdělení operátorům.

Při zkoušce přehledů a exportů zastoupil servisní technik pracovníka, který běžně zastává roli Manažer a nebyl časově dostupný. Pro tento účel mu byla dočasně přidělena aplikační role Manažer (`MANAGER`). Rozdíl mezi exporty vyžadoval vysvětlení. Detailní export slouží k práci s jednotlivými výsledky. Innogy export přidává přehled kontrol po dnech; v provozu jej typicky využívá manažer, nikoli servisní technik. Obě podoby zachovávají detailní záznamy a parametry výběru.

Obtížné hledání fyzických QR štítků lze zmírnit dokumentací s fotografií jejich umístění. Čitelnost fotografie za šera a vybíjení tabletu vyžadují provozní řešení a případné další měření. Úspěch ovládání sám o sobě nepotvrzuje kvalitu obrazu ani výdrž zařízení.

Uživatelské ověření potvrzuje funkčnost pracovních postupů včetně doručování e-mailů a otevření souboru ze SharePointu. Čtvrtá iterace je přijata pro pilotní používání.

Souhrn scénářů a výhrad je v [SCENARE.csv](SCENARE.csv). Pro další běh slouží [PROTOKOL.md](PROTOKOL.md). Automatizované zkoušky a aktuální regrese jsou popsány v [TESTOVANI.md](../spolecne/TESTOVANI.md).

## Závěrečné akceptační ověření

Samostatný [protokol UAT](UAT_scenare.md) zachycuje pět scénářů provedených 2.–5. 12. 2026 v nasazené aplikaci. Od průběžného pilotního ověření jednotlivých iterací je oddělen.
