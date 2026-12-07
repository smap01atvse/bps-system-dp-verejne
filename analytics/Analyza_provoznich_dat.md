# Analýza provozních dat a experimentální ověření

Výpočet dokončen 30. 11. 2026. Zdrojová databáze byla otevřena jen pro čtení.

Centrální evidence kontrol vytváří podklad pro posuzování opakovaných problémů a pro cílenější přípravu údržby. Tato kapitola podle bodu 6 zadání navrhuje a experimentálně ověřuje využití historických záznamů. Výpočet proběhl samostatně mimo produkční aplikaci nad dodanou kopií SQLite. Prokázal využitelný signál pro řazení kontrol podle uložené historie, současně však odhalil slabou přenositelnost rozhodovacího prahu do pozdějšího období. Výsledek proto neodůvodňuje automatické zavedení prediktivních upozornění do provozu.

## Analytická otázka a metodický postup

Provozní otázkou je, zda lze před následujícím zaznamenaným provedením kontroly určit položky, které si zaslouží zvýšenou pozornost. Analytická otázka zní: pomáhá dosavadní historie konkrétní kontroly odhadnout, že při jejím následujícím zaznamenaném provedení v jiném dni, nejvýše za sedm kalendářních dnů, bude uvedena mírná nebo závažná závada? Výsledkem je retrospektivní klasifikace budoucího uloženého stavu. Nejde o odhad zbývající životnosti zařízení ani o předpověď nové fyzické poruchy.

Postup navazuje na CRISP-DM: provozní problém se převádí na analytickou otázku, následuje porozumění datům, příprava souboru, modelování, vyhodnocení a rozhodnutí o využití výsledku. Metodika připouští i předání výsledku formou analytické zprávy; integrace modelu do uživatelského rozhraní není nezbytným výstupem každého experimentu (Oracle, b. r.). MMSP nadále organizuje vývoj aplikace; CRISP-DM zde vymezuje pouze navazující práci s daty.

Pro výpočet byl zvolen Python s pandas a scikit-learn. Skript umožňuje otevřít SQLite pouze pro čtení, zachovat identifikátory zdroje a přesně opakovat transformace i časové rozdělení. Použití BigML by samo o sobě neřešilo význam stavů, změny definic ani časové hranice. V tomto experimentu byla dána přednost explicitnímu postupu bez přenosu provozních řádků do další cloudové služby. Volba nástroje představuje realizační rozhodnutí, nikoliv podmínku splnění zadání.

## Zdroj dat a jeho omezení

Zdrojem jsou skutečné historické záznamy z předchozí provozní aplikace, nikoliv syntetické výsledky nových iterací. Na základě potvrzeného vymezení byly použity reporty od 14. 7. 2026 včetně. V dodané kopii první vybraný report pochází z 15. 7. a poslední z 27. 10. 2026. Vybraný soubor obsahuje 106 reportů, 8 030 výsledků, 264 původních identifikátorů kontrol a záznamy v 68 různých dnech. Tato čísla popisují dostupnou kopii; neprokazují úplnost všech povinností v provozech.

FinishedTasks byly spojeny s Reports přes Report_id. Datum pochází z reportu, nikoliv z nezávislé časové značky každého úkonu. ISO okamžiky se převádějí do Europe/Prague; samostatné datum se zachovává jako datum bez doplnění hodiny. Původní stav je interpretován podle tabulky Statuses: 0 znamená informaci, 1 bez závad, 2 mírnou a 3 závažnou závadu. Všech 8 030 vybraných výsledků má Done=1 a existující dnešní definici Tasks. Poslední zjištění není důkazem neměnnosti historické definice.

Soubor obsahuje 7 568 bezvadných výsledků, 91 mírných závad, 165 závažných závad a 206 informací. Celkem 256 řádků se závadou představuje přibližně 3,19 % vybraných výsledků. Opakované zaznamenání stejného problému není samostatnou poruchou. INFO není bezvadná fyzická kontrola. Chybějící report či chybějící den rovněž nelze převést na stav bez závady ani automaticky označit za nesplnění povinnosti.

Pro model byly vybrány hlavní BPS Rapotín a Vyškov, tedy Locations.Id 1 a 2 ve staré databázi. Obsahují 7 904 výsledků. Zbývajících 126 řádků pochází z pomocných oblastí, například elektro a SVR, s malými a odlišnými soubory; zůstaly v popisné analýze. Historická Locations označuje provoz, nikoliv podlokalitu nového datového modelu. Identita osoby, komentář, hodnotitel a servisní rozhodnutí nejsou použity jako prediktory.

Dodaná kopie neobsahuje obrazový obsah fotografií. Experiment proto nevyhodnocuje kvalitu snímků ani rozpoznávání závad z obrazu. Historie neposkytuje spolehlivě rekonstruované revize hodnocení: uložený stav mohl být při kontrole reportu změněn. Nelze doložit, kdy byl každý stav skutečně dostupný. Časové oddělení výpočtu tak omezuje technický únik mezi částmi souboru, ale neodstraňuje tuto nejistotu původní evidence. Závěry platí pro retrospektivní uložené stavy.

## Příprava analytického souboru

Základní jednotkou je původní kontrola v konkrétním provozu a místním dni reportu. Více záznamů stejné kontroly v jednom dni by při ponechání vytvářelo nerovnoměrné váhy a nejednoznačné pořadí. Proto se shodný stav sloučil do jediného analytického řádku se seznamem původních ID. Zdrojová databáze se neměnila. V hlavních BPS se tím počet snížil o 377 řádků; nebyl nalezen den s konfliktními stavy.

Kontrola názvů v historických výsledcích zjistila u jednoho identifikátoru změnu věcného popisu měření. Při změně normalizovaného názvu začíná nová epocha historie; cílová dvojice ani příznaky nepřecházejí přes tuto hranici. Toto pravidlo bylo doplněno po prvním pracovním výpočtu na základě auditu dat. Parametry modelu a časové řezy se neměnily. Tabulky níže vycházejí z následného opakovaného výpočtu. Normalizace sjednocuje pouze mezery, nikoliv význam názvů.

Pro každou fyzicky hodnocenou kontrolu se hledá bezprostředně následující den se záznamem stejné kontroly a epochy. Cíl y=1 znamená, že tento následující stav je mírná nebo závažná závada, y=0 znamená bez závady. Dvojice se použije jen při odstupu jednoho až sedmi dnů a při známém fyzickém stavu na obou koncích. Následující INFO se nepřeskakuje za účelem získání příznivějšího cíle. Poslední záznam, příliš vzdálený následující záznam ani INFO nevytvářejí negativní cíl.

Tabulka 13 – Postup vytvoření modelového souboru. Zdroj: vlastní výpočet.

| Krok | Počet řádků nebo dvojic |
| --- | --- |
| Výsledky ve vybraném období, všechny oblasti | 8 030 |
| Výsledky dvou hlavních BPS | 7 904 |
| Po sloučení shodných stavů kontroly v jednom dni | 7 527 |
| Po oddělení 206 dnů s INFO | 7 321 |
| Způsobilé dvojice s cílem do sedmi dnů | 6 393 |
| Vyloučené dvojice přes hranice časových částí | 392 |
| Trénink, validace a test celkem | 6 001 |

Příznaky vycházejí pouze z aktuální dokončené kontroly a její předchozí historie v období od potvrzené hranice. Předpověď tedy vzniká po dnešním záznamu a vztahuje se k následujícímu provedení, nikoliv k právě vyplňovanému formuláři. Dřívější fyzické výsledky mohou vstupovat do historie i tehdy, když samy neměly způsobilý následující cíl. INFO se nezapočítává do podílů závad a přerušuje jejich souvislou řadu. Nevyplněné dny se nedoplňují odhadem.

Tabulka 14 – Vstupní příznaky modelu. Zdroj: vlastní návrh.

| Příznak | Význam |
| --- | --- |
| Aktuální mírná a závažná závada | Dva indikátory aktuálního známého stavu. |
| Podíl závad ze tří a sedmi záznamů | Dva podíly mezi nejvýše 3 a 7 posledními ne-INFO výsledky včetně aktuálního. |
| Délka historie | Počet předchozích ne-INFO výsledků, nejvýše 20. |
| Předchozí odstup | Dny od předchozího denního záznamu, nejvýše 30; při chybějícím záznamu 0. |
| Chybějící předchozí záznam | Indikátor začátku historie dané epochy. |
| Řada závad | Počet po sobě následujících denních záznamů se závadou, nejvýše 7; nejde o kalendářní nepřerušenost. |

## Časové uspořádání experimentu

Hranice byly stanoveny podle přibližného poměru 60/20/20 souvislého kalendářního rozsahu hlavních BPS, nikoliv náhodným rozdělením jednotlivých řádků. Validace začíná 16. 9. a test 7. 10. 2026. Tréninkový cíl musí být znám před začátkem validace a validační cíl před začátkem testu; 392 dvojic přes tyto hranice bylo vyřazeno. Všechny kontroly stejného dne mají stejnou časovou příslušnost. Takové oddělení respektuje doporučení hodnotit časově závislá data na pozdějších pozorováních (The scikit-learn developers, b. r.-b).

Tabulka 15 – Časové části experimentu po vyřazení hraničních dvojic. Zdroj: vlastní výpočet.

| Část | Dny vstupů v roce 2026 | Dvojice | Cíle se závadou |
| --- | --- | --- | --- |
| Trénink | 15. 7.–14. 9. | 2 673 | 73 |
| Validace | 16. 9.–5. 10. | 1 301 | 64 |
| Test | 7. 10.–26. 10. | 2 027 | 70 |

Model byl odhadnut pouze na tréninku. Na validaci se zvolil rozhodovací práh maximalizující F1, při shodě vyšší práh. Poté zůstaly parametry i práh zmrazené. V testu lze postupně doplňovat historii o již pozorované dřívější výsledky, model se však nepřeučuje. Test tedy simuluje sled postupných odhadů ve známých provozech. Nejde o test na zcela nových zařízeních ani o více nezávislých opakování nasazení.

Standardizace se učí jen na tréninku a na další části se pouze aplikuje. Spojení standardizace a klasifikátoru v Pipeline omezuje záměnu těchto operací, kterou dokumentace uvádí jako častou příčinu úniku informace (The scikit-learn developers, b. r.-a). Datum budoucího záznamu se používá pouze pro vytvoření a kontrolu cíle; není prediktorem. Při posunu názvu se historie restartuje. Testové skóre nebylo použito pro následné přeladění modelu.

## Srovnávané metody a hodnocení

První reference vrací konstantní tréninkový podíl závad a při klasifikaci vždy bezvadný stav. Druhá přenáší poslední stav: po závadě očekává závadu, po bezvadném výsledku bezvadný výsledek. Jde o důležitou referenci, protože dlouhodobě neopravený problém se může hlásit opakovaně. Třetí metoda používá podíl pozitivních tréninkových cílů konkrétní kontroly a epochy vyhlazený globálním tréninkovým podílem se silou prioru deset pozorování; nová kontrola dostane globální podíl. Její práh se rovněž volí jen na validaci.

Zvoleným modelem je logistická regrese s osmi příznaky uvedenými v tabulce 14. Použita byla regularizace L2, C=1, solver lbfgs, nejvýše 2 000 iterací a vyvažování tříd podle tréninkových četností. Jde o malý a kontrolovatelný model pro omezený počet pozitivních příkladů; nebyla prováděna soutěž mnoha algoritmů ani hledání hyperparametrů. Parametr C řídí sílu regularizace a balanced upravuje váhy tříd podle jejich četnosti (The scikit-learn developers, b. r.-c). Výstup je zde interpretován jako skóre pro řazení, nikoliv jako provozně kalibrovaná pravděpodobnost.

Logistická regrese převádí lineární kombinaci standardizovaných příznaků z = β₀ + Σⱼ βⱼxⱼ pomocí funkce s = 1 / (1 + exp(−z)) na skóre mezi nulou a jedničkou. Klasifikační rozhodnutí porovnává s s předem zvoleným prahem. Vyvažování tříd a odlišné četnosti v dalších obdobích jsou důvodem, proč nebylo skóre bez další kalibrace vydáváno za skutečnou pravděpodobnost závady.

Hlavní metrikou řazení je average precision (AP). Precision udává podíl správných závad mezi označenými případy, recall podíl nalezených závad mezi všemi pozitivními cíli a F1 jejich harmonický průměr. AP shrnuje průběh precision a recall při změně prahu; není totožná s lichoběžníkovou plochou pod křivkou. Proto se používá přímo average_precision_score. K metrikám patří počty správných a chybných rozhodnutí; samotná accuracy by při převaze bezvadných záznamů poskytovala zavádějící obraz (The scikit-learn developers, b. r.-d).

Nejistota AP byla doplňkově posouzena párovým kruhovým blokovým bootstrapem kalendářních dnů testového intervalu: délka bloku sedm dnů, 1 000 replik a seed 42. V jednom vybraném dni zůstávají všechny jeho kontroly pohromadě a oba modely se porovnávají na stejném vzorku. Krátký interval a opakované kontroly stejné flotily však neumožňují vydávat tyto orientační intervaly za důkaz dlouhodobé stability nebo zobecnění mimo zkoumané provozy.

## Výsledky experimentu

Popisná analýza ukázala nerovnoměrné zastoupení závad v čase. Měsíční podíl závisí také na tom, které provozy a kontroly byly v daném měsíci zaznamenány. Nelze jej proto přímo interpretovat jako zhoršování technického stavu. Po sloučení shodných denních stavů ve všech oblastech zůstalo 253 denních záznamů se závadou; pět kontrol s nejvyšší četností tvořilo 123 z nich, přibližně 48,6 %. Koncentrace je podnětem k provoznímu rozboru opakovaných hlášení, nikoliv počtem nezávislých poruch.

![Obrázek 17 – Podíl řádků se závadou podle měsíce reportu před denním slučováním. Popisky udávají počet závad a všech výsledků. Zdroj: vlastní výpočet z provozní kopie.](results/monthly_faults.png)

Test obsahuje 2 027 způsobilých dvojic a 70 pozitivních cílů. Konstantní metoda dosáhla accuracy 96,55 %, přesto nenašla jedinou závadu. Tento výsledek potvrzuje nutnost hodnotit především pozitivní třídu. Logistická regrese dosáhla nejvyšší AP, tedy lepšího seřazení testových případů. Neznamená to současně nejlepší rozhodování při konkrétním prahu.

Tabulka 16 – Výsledky na časově odděleném testu. Prahy byly zvoleny před vyhodnocením testu. Zdroj: vlastní výpočet.

| Metoda | AP | Precision | Recall | F1 |
| --- | --- | --- | --- | --- |
| Vždy bez závady | 0,035 | 0,000 | 0,000 | 0,000 |
| Přenos posledního stavu | 0,291 | 0,547 | 0,500 | 0,522 |
| Historický podíl kontroly | 0,202 | 0,280 | 0,429 | 0,339 |
| Logistická regrese | 0,437 | 0,750 | 0,171 | 0,279 |

![Obrázek 18 – Precision a recall v testové části při změně prahu. Přerušovaná čára vyjadřuje testový podíl pozitivních cílů. Zdroj: vlastní výpočet.](results/precision_recall.png)

Validační F1 logistické regrese dosáhlo 0,763, avšak na pozdějším testu kleslo na 0,279. Zvolený práh skóre byl přibližně 0,999685; nelze jej číst jako 99,97% pravděpodobnost fyzické poruchy. Model v testu označil 16 případů, z nich 12 správně. Zachytil pouze 17,14 % pozitivních cílů. Přenos posledního stavu zachytil polovinu závad a dosáhl vyššího testového F1. Vyšší AP tedy nevyrovnává slabý přenos rozhodovacího prahu do dalšího období.

Tabulka 17 – Počty rozhodnutí při zmrazených prazích. Zdroj: vlastní výpočet.

| Metoda | TP | FP | FN | TN |
| --- | --- | --- | --- | --- |
| Vždy bez závady | 0 | 0 | 70 | 1957 |
| Přenos posledního stavu | 35 | 29 | 35 | 1928 |
| Historický podíl kontroly | 30 | 77 | 40 | 1880 |
| Logistická regrese | 12 | 4 | 58 | 1953 |

TP označuje správně předpovězenou závadu, FP plané označení závady, FN přehlédnutou závadu a TN správně předpovězený bezvadný výsledek. Pozitivním případem zůstává následující uložený stav, nikoliv nezávisle ověřená porucha.

U 1 963 dvojic, jejichž aktuální stav byl bez závady, následovalo 35 pozitivních cílů. Logistická regrese v této skupině při zmrazeném prahu neoznačila žádný případ; AP činilo přibližně 0,055. Část signálu celkového experimentu tedy souvisí s opakováním již hlášených problémů. Není doloženo, že model spolehlivě včas odhaluje nové závady. Ani přechod bez závady na závadu není automaticky novou fyzickou poruchou: předchozí kontrola ji mohla nezachytit.

Rozdíly jsou patrné i mezi provozy. Testová AP logistické regrese dosáhla přibližně 0,615 v Rapotíně a 0,182 ve Vyškově. Při stejném zmrazeném prahu model ve Vyškově nezachytil žádný z 27 pozitivních cílů. Doplňkový výběr dvojic s odstupem jediného dne měl 1 227 případů a 39 pozitivních cílů; AP bylo přibližně 0,395 a recall 0,179. Tyto řezy slouží k interpretaci omezení, nikoliv k dodatečnému výběru výhodnějšího modelu.

Orientační 95% bootstrapový interval AP logistické regrese je 0,230–0,670 a přenosu stavu 0,175–0,436. Párový rozdíl AP má interval přibližně 0,051–0,241. Výsledek podporuje přítomnost signálu pro řazení v této kopii, ale nenahrazuje prospektivní zkoušku. Koeficient s největší kladnou hodnotou po standardizaci patřil podílu závad mezi posledními sedmi ne-INFO záznamy. Příznaky jsou vzájemně závislé, takže jednotlivé koeficienty nelze interpretovat jako příčinné účinky.

## Interpretace pro provoz a další sběr dat

Bezprostředně použitelným výstupem je přehled opakovaných hlášení a jejich koncentrace podle kontrol a provozů. Vedoucí může ověřit, zda se opakuje neopravený problém, nejednoznačné zadání kontroly nebo rozdílná interpretace stavu. Bez znalosti počtu naplánovaných kontrol a provozního zatížení však nelze porovnávat pracovní výkon osob ani spolehlivost různých strojů prostým počtem závad.

Model lze chápat jako kandidáta pro budoucí seznam položek ke zvýšené pozornosti. Před jeho využitím je nutné průběžně ukládat neměnný původní výsledek, okamžik dostupnosti, revize hodnocení, vazbu na servisní případ a jeho uzavření. Tyto údaje nové řešení odděluje; jejich skutečnou provozní úplnost je třeba doložit delším sběrem. Pro predikci fyzických poruch by navíc byly zapotřebí nezávislé údaje o odstávkách, zásazích, zatížení či čidlech. Různorodé textové hodnoty ze staré databáze nebyly bez ověření jednotek spojeny do jedné číselné veličiny.

Navazující ověření má proběhnout prospektivně: model a práh se stanoví předem, odhady se průběžně uchovají a následné skutečné výsledky se k nim doplní až po jejich vzniku. Současně je nutné určit přijatelný počet upozornění a náklady přehlédnutí závady. Výsledek současného experimentu neopravňuje rušit povinné kontroly, měnit jejich frekvenci ani přenechat rozhodnutí o servisu modelu. Nenahrazuje provozní hodnocení reportu.

## Reprodukovatelnost a vztah k zadání

Příloha experimentu obsahuje analyze.py, reproduce_from_csv.py, test_analysis.py, protokol návrhu a jeho datově odůvodněný dodatek, requirements.txt, slovník proměnných, výsledné CSV, grafy a strojově čitelné results.json. Zdroj identifikuje SHA-256 uvedený v README. Výpočet používá Python 3.12.14, pandas 2.2.3 a scikit-learn 1.8.0; další přesné závislosti uvádí requirements.txt. Datum výpočtu se neztotožňuje s daty historických reportů.

Kontroly ověřily zachování kontrolního součtu SQLite, známé stavy, výhradně budoucí cíle a dostupnost tréninkových i validačních cílů před další částí. Test neměnnosti prefixu doložil, že připojení budoucích záznamů nemění dřívější příznaky. Osm automatizovaných zkoušek zahrnulo INFO, konec historie, sloučení a konflikt denních stavů, změnu definice, místní datum, sedmidenní horizont a volbu prahu. Opakovaný úplný běh vytvořil shodných dvanáct výstupních souborů po bajtech. Shoda se vztahuje k uvedenému prostředí; není náhradou věcné validace zdrojových záznamů.

Experiment pokrývá bod 6 zadání a DC7 formulací otázky, přípravou skutečných dat, porovnáním metod a časově odděleným ověřením. Přínosem je vymezení možností evidence a předpokladů další predikce. Úspěšná prediktivní údržba doložena není. Historický import do Azure SQL je samostatný navazující úkol; pro výpočet nebyl potřebný a nebyl proveden.

## Použité metodické zdroje

Oracle. (b. r.). Data mining process. In Oracle Data Mining Concepts 10g Release 2. https://docs.oracle.com/html/B14339_01/5dmtasks.htm

The scikit-learn developers. (b. r.-a). Common pitfalls and recommended practices. Scikit-learn 1.8.0 documentation. https://scikit-learn.org/1.8/common_pitfalls.html

The scikit-learn developers. (b. r.-b). Cross-validation: Evaluating estimator performance. Scikit-learn 1.8.0 documentation. https://scikit-learn.org/1.8/modules/cross_validation.html

The scikit-learn developers. (b. r.-c). LogisticRegression. Scikit-learn 1.8.0 documentation. https://scikit-learn.org/1.8/modules/generated/sklearn.linear_model.LogisticRegression.html

The scikit-learn developers. (b. r.-d). Metrics and scoring: Quantifying the quality of predictions. Scikit-learn 1.8.0 documentation. https://scikit-learn.org/1.8/modules/model_evaluation.html
