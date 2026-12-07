# Elektronická příloha diplomové práce

Repozitář `bps-system` obsahuje zdrojové verze jednotlivých iterací a výslednou verzi aplikace. Následující názvy větví jsou určeny pro předání zdrojů. Nejde o tvrzení, že větve nebo tag již existují na GitHubu.

| Větev | Zdrojový adresář v ZIP | Rozsah migrací | Vazba na práci |
|---|---|---|---|
| `I1` | `BPS_I1_source/bps-system` | 001–011 | 5.2 |
| `I2` | `BPS_I2_source/bps-system` | 001–012 | 5.3 |
| `I3` | `BPS_I3_source/bps-system` | 001–013 | 5.4 |
| `I4` | `BPS_I4_source/bps-system` | 001–014 | 5.5 a 6 |
| `main` | `main/bps-system` | 001–014 | Výsledná aplikace, kapitoly 4.5 a 5–7 |

V každé větvi je kořenem obsah adresáře `bps-system`, nikoli jeho nadřazený archivní adresář. Větev `main` obsahuje stejný aplikační kód jako I4 a navíc analytický experiment. Migrační identifikátory a jejich kontrolní součty jsou v `docs/verification/migrace.csv` v každé větvi. Období iterací, datum v identifikátoru migrace a datum konkrétního testu označují různé údaje.

## Orientace v podkladech

| Kapitola práce | Podklady v repozitáři |
|---|---|
| 3 a 4 | `docs/spolecne/ARCHITEKTURA.md`, `DATABAZE.md`, `package-lock.json`, `prisma/schema.prisma` |
| 5 | `docs/iterace/I1/` až `I4/`, `apps/`, `prisma/migrations/` |
| 6.1–6.3 | `docs/verification/`, `docs/acceptance/UAT_scenare.md`, `tests/`, `apps/api/test/` |
| 6.4 | `docs/spolecne/NASAZENI.md`, `docs/deployment/overeni-nasazeni-2026-12-06.md`, `deploy/` |
| 6.5 | `docs/performance/README.md`, `performance-tests/` a `results/` pod `docs/performance/` |
| 4.5 a 7 | `analytics/README.md`, `analytics/requirements.txt`, `analytics/results/` a analytické skripty |

## Příprava repozitáře a odevzdání

- Vytvořit větve I1–I4 a main z odpovídajících adresářů. Pokud jsou importovány jako nové commity, použít skutečné datum importu; nepředstírat historické commity. Pokud existuje původní Git historie, zachovat ji.
- Zkontrolovat `git status`, obsah indexu a oprávnění k publikaci. `.env`, hesla, tokeny, osobní údaje a zdrojová provozní databáze do repozitáře nepatří. Odvozená analytická CSV stále obsahují provozní údaje a původní identifikátory; jejich zpřístupnění musí být schváleno společností EFG. Bez schválení využít neveřejný repozitář a řízenou elektronickou přílohu pro oprávněné posuzovatele. Pokud má veřejná verze data vynechat, musí být tento rozdíl v příloze B uveden.
- `.gitignore` záměrně ignoruje běžné logy. Mají-li být ve větvi main i dva dodané protokoly analytického experimentu, přidat výhradně `git add -f analytics/checks.log analytics/csv-replay.log` po kontrole jejich obsahu. Nepřidávat všechny ignorované soubory.
- Po ověření obsahu vytvořit tag `v1.0` na skutečném finálním commitu main. Zapsat URL repozitáře, tag a výstup `git rev-parse HEAD` do přílohy B. U neveřejného repozitáře zajistit přístup oprávněným posuzovatelům.
- ZIP v InSIS ponechat jako samostatně čitelnou přílohu. Zkontrolovat, že odpovídá skutečně předaným verzím a obsahuje podklady ke kapitole 7. Nově spuštěné testy ani přepočty nesmějí přepsat původní výsledky bez odpovídající aktualizace protokolů.

Konkrétní licenční podmínky, souhlas s veřejným zveřejněním a skutečné adresy GitHubu nejsou v těchto podkladech doloženy.
