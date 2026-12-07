# Slovník analytických dat

Všechny soubory jsou CSV v UTF-8, oddělovač čárka, desetinná tečka. Prázdná hodnota znamená chybějící nebo nedefinovaný údaj, nikoliv nulu. Datum má formát YYYY-MM-DD; časová značka reportu je zachována také v původním textu.

## Výběr a jednotka

Hranice výběru je místní den reportu >= 2026-07-14. ISO okamžik s časovou zónou se převede do Europe/Prague; datum bez zóny se nedoplňuje vymyšlenou hodinou. Datum reportu není spolehlivou značkou dokončení každé kontroly nebo dostupnosti jejího hodnocení.

Hlavní modelovaná řada = plant_id, task_id, epoch. Epocha se zvýší při změně normalizovaného historického názvu kontroly (sjednocení mezer). Jednotlivé denní pozorování = tato řada a místní den. Sloučení stejných stavů je pouze analytická transformace, ne odstranění výsledků z databáze.

## Pole výběru a denních řádků

| Pole | Význam |
| --- | --- |
| result_id | Původní FinishedTasks.Id. |
| task_id | Původní FinishedTasks.Task_Id. Používá se k propojení historie, není příznakem logistické regrese. |
| report_id | Původní Reports.Id. |
| report_date | Původní Reports.Date. |
| plant_id | Původní Reports.Location_id; 1 Rapotín BPS, 2 Vyškov BPS, 3 Mostek, 4 Rapotín elektro, 6 Vyškov elektro, 8 SVR Vyškov. Jde o historickou sémantiku, nikoliv podlokality nového datového modelu. |
| status | 0 INFO, 1 bez závad, 2 mírná závada, 3 závažná závada; -1 je jen analytický příznak konfliktního dne, v dodaném hlavním souboru nenastal. Uložený stav nemusí být původním stavem před hodnocením. |
| done | Původní FinishedTasks.Done; ve výběru vždy 1. |
| reviewed | Původní příznak zhodnocení reportu; nepoužívá se pro predikci. |
| definition_id, device_id | Dnešní dohledaná definice a zařízení; nejsou historicky verzovanou definicí a nejsou prediktory. |
| day | Místní den reportu. |
| name_signature | SHA-256 normalizovaného historického názvu, zkrácený na 16 hex znaků. Slouží jen k detekci změny popisu. |
| epoch | Pořadí epochy názvu v řadě daného provozu a task_id. |
| conflict | Nesouhlas stavů nebo názvů uvnitř jednoho denního seskupení; takový den je nezpůsobilý a nepřeskakuje se. |
| source_count | Počet zdrojových výsledků sloučených do denního řádku. |
| source_ids, report_ids | Původní ID oddělená středníkem; umožňují vrátit se ke zdrojovým záznamům. |

## Modelové příznaky a cíle

| Pole | Význam a dostupnost |
| --- | --- |
| current_minor, current_major | Aktuální známý stav kontroly, dva indikátory. |
| current_fault | Aktuální status patří do {2,3}; referenční pravidlo, logistická regrese používá minor/major zvlášť. |
| fault_fraction_3, fault_fraction_7 | Podíl závad mezi nejvýše 3 nebo 7 posledními ne-INFO záznamy včetně aktuálního, vždy jen v aktuální epoše. Při kratší historii je jmenovatelem skutečný počet. |
| history_count | Počet předchozích ne-INFO záznamů, oříznutý na 20. |
| previous_gap | Kalendářní dny od předchozího denního záznamu (i INFO), nejvýše 30. Na začátku epochy 0 spolu s no_previous=1. |
| no_previous | Indikátor, že neexistuje předchozí denní záznam téže epochy. |
| fault_streak | Délka poslední řady denních záznamů se závadou, nejvýše 7. INFO a bezvadný stav řadu přeruší; nejde o řadu po sobě jdoucích kalendářních dnů. |
| target_day | Den bezprostředně následujícího záznamu v dané řadě; používá se pro cíl a časovou kontrolu, není příznak. |
| target | 1, pokud následující stav je 2 nebo 3, jinak 0 pro status 1. Dvojice s INFO, neznámým dalším stavem či mezerou nad sedm dnů nemá platný cíl. |
| gap | Kalendářní odstup target_day − day; znám až při retrospektivním sestavení, není příznak. |
| score_* | Skóre čtyř metod, připojené po vyhodnocení k test.csv. Není vstupem tréninku. |
| prediction_* | Klasifikace score >= práh zmrazený podle validace; není vstupem tréninku. |

Scénář je sekvenční: po aktuálním známém výsledku odhadujeme další zaznamenaný výsledek. Dřívější testové výsledky mohou být při dalším odhadu součástí historie. Váhy modelu, standardizace a prahy se tím nemění. Tato simulace neprokazuje, že každá historická hodnota byla v daném dni skutečně dostupná.

## Metriky

AP = average precision podle sklearn.metrics.average_precision_score, nikoliv lichoběžníková PR-AUC. Precision = TP/(TP+FP), recall = TP/(TP+FN), F1 = 2PR/(P+R). Při nulovém počtu označených případů je precision a F1 ve výstupu 0 (zero_division=0). AP je null ve skupině bez pozitivních cílů. TP je správně označená závada, FP plané označení, FN přehlédnutí a TN správně předpovězený bezvadný výsledek. Všechny cíle znamenají stav evidence, nikoliv fyzicky potvrzenou novou poruchu.

Intervaly AP jsou percentilové 95% intervaly z 1000 párových kruhových blokových bootstrapů kalendářních dnů testu. Blok má sedm dnů. Všechny řádky dne se vybírají společně; repliky s jedinou třídou jsou vynechány a skutečný počet je v results.json. Jde o orientační citlivost na výběr tohoto krátkého období, nikoliv nezávislou validaci mimo stejné provozy.
