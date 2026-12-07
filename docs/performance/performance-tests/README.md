# Výkonnostní test API a lokálního SQL Serveru

Test je určen pro **finální I4** a již existující, plně migrovanou, zahoditelnou databázi **bps_test**.

Test nespouštějte nad pracovní ani produkční databází. Skript ověří parametr URL i skutečné SQL `DB_NAME()`. Databázi nemaže ani neresetuje. Vytvoří samostatnou syntetickou BPS, testovacího správce a až 20 operátorů, 20 okruhů, 20 zařízení a 200 kontrol. Tyto záznamy a audit zůstanou v testovací databázi. Po testu lze celou zahoditelnou bps_test obnovit běžným izolovaným testovacím postupem.

## Spuštění

1. Otevřete tentýž Dev Container, ve kterém fungují SQL integrační testy. Tam je SQL hostname `sql`; při spuštění přímo na x86_64 hostiteli je obvykle `localhost`. Použijte `.env.test`.
2. V kořeni projektu spusťte:

```bash
npm ci
npm run db:generate
npm run build
```

Nejprve ověřte, že `.env.test` směřuje na samostatný testovací SQL Server a zahoditelnou databázi `bps_test` se všemi 14 migracemi. Pokud není připravená, použijte izolovaný postup v [příručce testování](../../spolecne/TESTOVANI.md), který databázi resetuje. Na pracovní ani produkční databázi tento postup nepatří.

Z kořene `bps-system` lze spustit dvě samostatná měření. Výstupy ukládejte do nových adresářů mimo dodané výsledky.

**Profil odpovídající běžnému provozu** (1, 2, 3 a 5 operátorů, 60 s na fázi, prodleva 3 s):

```bash
env -u DATABASE_URL BPS_PERF_CONFIRM=isolated-sql \
  VUS=1,2,3,5 SECONDS=60 THINK_MS=3000 TASKS_PER_USER=10 \
  BPS_PERF_OUTPUT=../bps-performance-sql-realistic \
  node --env-file=.env.test docs/performance/performance-tests/sql-load.mjs .
```

**Intenzivní profil** (1, 5, 10 a 20 operátorů, 30 s na fázi, prodleva 500 ms):

```bash
env -u DATABASE_URL BPS_PERF_CONFIRM=isolated-sql \
  VUS=1,5,10,20 SECONDS=30 THINK_MS=500 TASKS_PER_USER=10 \
  BPS_PERF_OUTPUT=../bps-performance-sql-intensive \
  node --env-file=.env.test docs/performance/performance-tests/sql-load.mjs .
```

Výstup `sql-load-diagnostic.json` bude v adresáři určeném `BPS_PERF_OUTPUT`. Nenulový návratový kód může označovat zjištěná selhání požadavků; zkontrolujte diagnostický výstup. Pro každý profil je vhodné použít samostatně připravenou testovací databázi. Aktuální skript obsahuje rozšířenou diagnostiku; původní intenzivní měření používalo starší verzi skriptu uloženou v `../results/sql/script-v1.mjs` a jeho výstup je `../results/sql/sql-load.json`. Nový běh se stejnou zátěží nemusí dát totožné časy ani chybovost.

## Co se měří

Počet operátorů, délka fáze a prodleva mezi cykly jsou konfigurovatelné; výchozí hodnoty odpovídají intenzivnímu profilu. Každý operátor má vlastní okruh a token a opakuje načtení denního plánu, načtení detailu výkonu a uložení jednoho výsledku. Mezi pracovními cykly čeká po dobu nastavenou parametrem THINK_MS. Měří se HTTP odezvy jednotlivých operací včetně SQL, p50, p95, maxima, chybovost, dosažený počet požadavků za sekundu, využití CPU společného procesu API a generátoru zátěže a odezva jeho event loopu.

Je to uzavřený model s daným počtem uživatelů. Počet požadavků není zvenčí vynucený, při zpomalení klesá jejich frekvence. Výsledek proto není automaticky maximální kapacita systému. Zátěž 20 operátorů je průzkumná hodnota, nikoli uživatelem potvrzený požadavek.

Spouští se skutečný NestJS modul aplikace pouze na loopbacku na náhodném portu. Ověřování JWT používá skutečný produkční verifier a syntetické lokální RSA klíče, podobně jako existující HTTP+SQL integrační sada. Provozní HTTP logování je v tomto testu vypnuté. Generátor i API běží v jednom Node procesu, proto se RAM a CPU vykazují společně. Výstup obsahuje verzi Node, procesor a kontrolní součet lockfilu. Pro úplnou reprodukci si zaznamenejte také verzi SQL Serveru a limity jeho kontejneru.

Parametry lze omezit proměnnými `VUS` (nejvýše 20), `SECONDS` (5–120), `THINK_MS` (100–5000), `TASKS_PER_USER` (1–50) a `BPS_PERF_OUTPUT` (adresář výstupu). Výchozí test zapisuje jen výsledky svých syntetických okruhů.
