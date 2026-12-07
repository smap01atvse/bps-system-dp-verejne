# Uživatelské rozhraní

Grafický návrh Pavlíny Kuricové je podkladem pro rozložení obrazovek, barevnost stavů, typografii a ovládací prvky. Aplikace má hlavní přepínač Technický pohled, Správa provozu a Servisní inspekce. Správa provozu obsahuje vlastní vodorovné záložky; jejich dostupnost závisí na roli. Technický pohled slouží každé roli pro vlastní přidělené okruhy.

## Důležité pracovní obrazovky

Denní plán seskupuje okruhy, zařízení a kontroly. QR otevře příslušné zařízení, samotný řádek kontroly otevírá formulář. Uložení formuláře vrací uživatele do plánu. Dokončení a odeslání vybraných okruhů probíhá přímo pod plánem. Po odeslání se zobrazí závěrečná karta, pokud již nejsou vlastní úkoly k vyplnění.

Hodnocení reportu standardně zobrazuje Jen závady; lze přepnout na Všechny kontroly. Detail reportu rozlišuje čekající a dokončené hodnocení a původní výsledky. Hlavní servisní pohled zobrazuje potvrzené závady a umožňuje odeslat společnou inspekci. Vnitřní záložka Servisní inspekce ve Správě provozu zobrazuje historii odeslaných inspekcí, včetně souhrnu Opraveno celkem. Obě agendy mají stejný název, ale jinou úlohu.

Provozní sdělení nemají samostatnou původní grafickou předlohu; navazují na styl ostatních obrazovek. Rozhraní používá projektové SVG ze složky `apps/web/public/icons`.

## Ověření a změny

Aktuální prohlížečové testy kontrolují vybrané barvy, načtení obrázků, dotykové rozměry a přetečení stránky při různých šířkách. Uložení snímku obrazovky není automatické porovnání s Figmou. Úplná grafická shoda se posuzuje také ručně. Výsledek regrese a postup spuštění jsou v [TESTOVANI.md](TESTOVANI.md).

Při úpravě popisků a navigace se aktualizuje výběr prvků v testech při zachování ověřovaného pravidla. Funkční problém se neřeší odstraněním očekávání nebo označením neprovedené úlohy za úspěšnou.
