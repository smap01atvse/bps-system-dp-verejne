# Výkonnostní ověření BPS – finální I4

Laboratorní měření provedeno 6. 12. 2026 nad iterací 4 projektu BPS

## Co je hotové a co ještě chybí

Bylo provedeno 100 měřených průchodů uživatelským rozhraním, 180 generování Excelu a 40 měření agregace výsledků. Zahřívací běhy se do uvedených počtů nezapočítávají. Prohlížeč nezaznamenal žádnou neošetřenou chybu. U všech devíti vzorových Excelů prošly kontroly ZIP, XML a počtu detailních řádků.

**Laboratorní část byla doplněna uživatelskými běhy skutečného HTTP API se SQL Serverem. Intenzivní zátěž odhalila chyby při souběhu; doplněný provozní profil s třísekundovou prodlevou prošel při 1–3 operátorech bez neúspěšného HTTP požadavku. Při pěti operátorech zůstalo jedno selhání.**

## Podmínky a opakovatelnost

- Linux, Node 24.22.3, headless Chromium 158.0.8127.0.
- Rozhraní běželo ze sestavení Vite v produkčním režimu. Vstupem však byla oddělená testovací stránka s reálnými komponentami aplikace a syntetickým API. Přihlašovací vstup produkční aplikace nahrazen nebyl v jejím zdroji, pouze v tomto testovacím sestavení.
- Viewport 1 024 × 768, vypnutá browserová cache, předpočítané gzip odpovědi. Síť byla emulována latencí 20 ms, stahováním 10 Mbit/s a odesíláním 2 Mbit/s. Zpomalení CPU 4× je umělá laboratorní varianta, ne kalibrace konkrétního tabletu.
- Každý profil UI měl dva zahřívací a 20 měřených běhů, vždy v novém browserovém kontextu. Start browserového procesu, nastavení emulace a přihlášení nejsou zahrnuty do odezvy.
- Každá varianta Excelu měla dva zahřívací a 20 měřených běhů; agregace dva zahřívací a 10 měřených běhů. Vstupní syntetická data se připravila před měřením. Každá varianta běžela v samostatném procesu, mezi měřeními CPU se volalo explicitní GC mimo měřený úsek.
- Závěrečná UI a CPU měření se nepřekrývala. p95 se počítá metodou nearest-rank. Jde o malé průzkumné vzorky, u 10 opakování odpovídá takto vypočtený p95 maximu.

## Odezva rozhraní

Čas načtení znamená dobu od zahájení navigace do zobrazení očekávaných řádků, dokončení načtení fontů a dvou animačních snímků. Časy akcí zahrnují kliknutí automatizovaného browseru, dosažení očekávaného stavu a dva animační snímky. Nejde o metriky INP.

| Profil | Načtení připravené obrazovky p95 (ms) | Otevření kontroly p95 (ms) | Uložení INFO p95 (ms) |
|---|---:|---:|---:|
| Obchůzka, 1 kontrola, CPU 1× | 657.4 | 82.0 | 58.3 |
| Obchůzka, 1 kontrola, CPU 4× pomalejší | 790.6 | 146.9 | 111.0 |
| Správa, 7 kontrol | 777.3 | — | — |
| Denní plán, 200 kontrol | 671.9 | 83.3 | — |
| Denní plán, 1 000 kontrol | 666.0 | 82.8 | — |

U administrace trvalo přepnutí na Reporty v p95 65.8 ms a otevření detailu reportu 83.5 ms. Otevření a uložení kontroly pracují s nahrazeným API, tato čísla neobsahují databázový zápis. Pro obchůzku byl záměrně použit jednoduchý scénář s jednou kontrolou. Větší plány obsahovaly 200 a 1 000 syntetických kontrol rozdělených do tří okruhů a zobrazovaly výchozí rozbalení aplikace.

V laboratorních průchodech se neobjevilo výrazné prodloužení odezvy při zvýšení počtu kontrol na 1 000. Drobné rozdíly mezi 200 a 1 000 kontrolami nelze vykládat jako zrychlení s větším objemem dat. Zjednodušené syntetické odpovědi nemohou zastoupit skutečný rozsáhlý plán načítaný z SQL.

Skript ukládá také laboratorní LCP, CLS a dlouhé úlohy. Tyto pomocné hodnoty nejsou terénními Core Web Vitals. Hodnocení skutečného provozu vyžaduje měření na cílových zařízeních; úspěšnost všech Core Web Vitals ani INP tímto testem nebyla prokázána.

## Generování Excelu

Měřena je skutečná funkce `reportWorkbook` ze sestaveného backendu. Zahrnuje vytvoření tabulek, XML a synchronní kompresi XLSX. Data obsahují nejvýše 200 různých kontrol, 20 zařízení a 20 jmen operátorů. List servisních inspekcí je v této sadě prázdný. Limit 20 000 odpovídá aplikačnímu limitu výsledků, nebyl překračován.

| Režim | Výsledků | Dnů | Medián (ms) | p95 (ms) | Maximum RSS procesu (MiB) |
|---|---:|---:|---:|---:|---:|
| DETAIL | 100 | 31 | 1.6 | 2.3 | 48.4 |
| MATRIX | 100 | 31 | 7.7 | 8.9 | 76.0 |
| DETAIL | 1000 | 31 | 10.4 | 19.8 | 85.3 |
| MATRIX | 1000 | 31 | 24.5 | 27.7 | 126.3 |
| DETAIL | 5000 | 31 | 54.2 | 89.0 | 217.4 |
| MATRIX | 5000 | 31 | 73.2 | 82.3 | 224.2 |
| DETAIL | 20000 | 31 | 244.6 | 270.9 | 453.5 |
| MATRIX | 20000 | 31 | 275.6 | 291.2 | 493.4 |
| MATRIX | 20000 | 365 | 489.2 | 569.4 | 705.3 |

Všechny soubory v této datové sadě zůstaly pod aplikačním limitem 4 MiB. To neplatí automaticky pro jiné obsahy buněk nebo větší počet různých kontrol.

**Paměť je důležité zjištění:** u roční matice s 20 000 výsledky dosáhl proces přibližně 705 MiB RSS, přestože výsledný soubor měl jen přibližně 1,95 MiB. RSS je maximum celého procesu během zahřívacích a měřených opakování, včetně V8, vstupních dat a nativních bufferů. Není to přírůstek alokace jedné operace ani měření celé provozní služby. Ukazuje však, že komprimovaná velikost souboru sama neomezuje pracovní paměť.

![Doba a paměť generování exportů](exporty_vykon.png)

## Agregace dat pro přehled a export

Měřena je skutečná funkce `reportingData`, které test místo Prisma dotazů vrací předem sestavené objekty. Výsledky proto vyjadřují pouze zpracování již načtených dat v Node, nikoli dobu dotazů nebo přenos dat z SQL.

| Výsledků a závad | Reportů | Medián (ms) | Maximum z 10 běhů (ms) | Maximum RSS procesu (MiB) |
|---|---:|---:|---:|---:|
| 100 | 5 | 0.5 | 0.6 | 64.5 |
| 1000 | 50 | 6.6 | 28.7 | 70.0 |
| 5000 | 250 | 93.3 | 99.3 | 90.4 |
| 20000 | 1000 | 688.8 | 711.0 | 201.6 |

U největší sady může už samotná agregace trvat kolem 0,7 s bez SQL. Ve zdroji jsou uvnitř průchodů opakovaná vyhledávání přes `reports.find`, `faults.find` a `inPeriod.find`. To je konkrétní kandidát pro optimalizaci pomocí map podle ID. Zjištění je podloženo měřením růstu doby a kontrolou kódu; nebyla provedena optimalizace ani srovnávací běh upravené verze.

Doby dvou samostatných p95 nelze sečíst a vydávat za p95 celého API. Výkon kompletního exportního požadavku zůstává k ověření nad SQL.

## Doplněné měření skutečného HTTP API a SQL Serveru

Soubor obsahuje 572 požadavků, z nichž 544 skončilo HTTP 200, 26 HTTP 500 a 2 HTTP 409. Celkový podíl neúspěšných požadavků je 4,90 %. Souhrnné počty a p50/p95 byly nezávisle přepočteny z jednotlivých vzorků a shodují se s uloženými statistikami. Výstup sám neobsahuje čas začátku měření; datum zde označuje předání a vyhodnocení, nikoli dodatečně doložený čas běhu.

**Výsledek neprokazuje spolehlivou obsluhu více souběžných operátorů.** Jeden operátor dokončil 39 pracovních cyklů bez chyby. Při pěti operátorech selhalo všech pět pracovníků během prvního cyklu a fáze se ukončila přibližně po osmi sekundách, před plánovanými třiceti. Vyšší fáze pokračovaly už jen se zbytkem původních operátorů.

| Operátorů na začátku | Skutečná délka (s) | Požadavků | HTTP 500 / 409 | Neúspěšných požadavků | Aktivních operátorů na konci | Celkové p95 (s) |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 30.5 | 117 | 0 / 0 | 0.00 % | 1 | 0.162 |
| 5 | 8.0 | 11 | 5 / 0 | 45.45 % | 0 | 7.987 |
| 10 | 30.7 | 226 | 6 / 1 | 3.10 % | 3 | 1.723 |
| 20 | 31.7 | 218 | 15 / 1 | 7.34 % | 4 | 9.490 |

| Počáteční operátoři | Denní plán p95 (ms) | Detail výkonu p95 (ms) | Uložení výsledku p95 (ms) |
|---|---:|---:|---:|
| 1 | 170.9 | 45.3 | 111.4 |
| 5 | 7986.6 | 59.4 | 7465.9 |
| 10 | 1999.9 | 1424.5 | 1472.1 |
| 20 | 8473.2 | 4952.3 | 9585.2 |

Tyto percentily zahrnují i neúspěšné HTTP odpovědi. Například při 20 operátorech má uložení p95 přibližně 9,59 s, přičemž 11 ze 71 pokusů o uložení skončilo HTTP 500. Při pěti operátorech jsou jen tři pokusy o uložení a všechny selhaly. Jejich p95 je tedy prakticky maximem velmi malého neúspěšného vzorku, nikoli stabilní odezvou služby.

![Odezvy a chybovost SQL testu](sql-zatez.png)

### Omezení dodaného běhu

Skript má uzavřený model s prodlevou 500 ms mezi cykly a při první chybě daného operátora ukončí. Při 10 operátorech tak do konce pracovaly jen 3 a při 20 jen 4. Nelze proto vykládat nižší procento chyb ve fázi 10 oproti fázi 5 jako lepší stabilitu při vyšší zátěži. Stejně tak nelze dosažené RPS považovat za kapacitu pro trvale aktivních 10 nebo 20 uživatelů. Předchozí neúspěšná fáze může ovlivnit následující; jednotlivé úrovně nebyly nezávisle zopakovány.

Test založil 20 syntetických operátorů, každému přidělil 10 kontrol ve vlastním okruhu, a prováděl načtení plánu, načtení výkonu a změnu výsledku. Nešlo o soutěž více klientů o stejný výsledek, kde by byl verzovací konflikt záměrnou součástí scénáře. Z HTTP 409 však nelze bez původní příčiny určit konkrétní druh konfliktu.

### Co je potvrzené a co je zatím hypotéza

Potvrzené jsou opakované chyby při souběhu a výrazné prodloužení odezvy některých operací. Původní skript však vypnul serverové logování a neuložil databázové kódy chyb. Je to nedostatek diagnostiky tohoto skriptu; z HTTP 500 nelze určit, zda šlo o deadlock, vypršení transakce, problém poolu nebo jinou chybu. Ani HTTP 409 samo neprokazuje deadlock. Nelze potvrdit ztrátu nebo poškození uložených dat; integritu stavů po chybách tento zátěžový běh úplně neověřuje.

Kontrola dostupného zdroje ukazuje tři místa, která je vhodné prověřit:

- `apps/api/src/domain-context.ts`: zápisové operace používají společný `UPDLOCK,HOLDLOCK` na řádku `Bootstrap`, takže se mohou navzájem blokovat i při práci s různými okruhy.
- `apps/api/src/transaction.ts`: společný helper používá `Serializable`, výchozí timeout 5 s a omezeně opakuje P2034. Není zjištěno, který konkrétní databázový kód nastal v tomto běhu.
- `apps/api/src/executions/executions.ts`: denní plán načítá okruhy a výkony pro celou BPS a teprve poté filtruje viditelnost operátora v aplikaci. To může prodlužovat čtecí transakci a zvětšovat rozsah zámků.

Jde o kandidáty podle kódu, nikoli o potvrzenou jedinou příčinu. Dokumentace Microsoftu popisuje rozsahové zámky `Serializable`, dokumentace Prisma v6 popisuje transakční timeout a P2034 při konfliktu/deadlocku. Vztáhnout konkrétní vysvětlení na tento běh lze až podle diagnostického výstupu. Samotné zvýšení timeoutů nebo plošné snížení izolace není ověřenou opravou.

## Profil odpovídající očekávanému provozu: 1–5 operátorů

Každá fáze měla plánovanou délku 60 s a prodlevu 3 s mezi pracovními cykly. Datová sada obsahovala 5 syntetických operátorů, každého s vlastním okruhem a 10 kontrolami, tedy celkem 50 kontrol. Cyklus opět tvořilo načtení plánu, načtení detailu a uložení výsledku.

| Operátorů | Požadavků | Neúspěšných | Plán p95 (ms) | Detail p95 (ms) | Uložení p95 (ms) | Maximum všech odezev (ms) |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 57 | 0 | 95 | 54 | 115 | 115 |
| 2 | 114 | 0 | 116 | 49 | 113 | 308 |
| 3 | 159 | 0 | 1676 | 84 | 341 | 4570 |
| 5 | 168 | 1 | 4883 | 94 | 4527 | 9854 |

**Při 1–3 operátorech všech 330 požadavků skončilo úspěšně a žádný pracovník nebyl ukončen kvůli chybě.** Při pěti operátorech došlo k jednomu neúspěšnému uložení HTTP 500 z celkem 168 požadavků (0,60 %). Tento pracovník poté skončil, takže závěr fáze již není zátěží pěti aktivních uživatelů. Celkově nový soubor obsahuje 498 požadavků, z toho 497 úspěšných.

Při třech operátorech byl p95 samotného načtení plánu 1 676 ms, detailu 84 ms a uložení 341 ms. Agregovaný p95 všech typů požadavků byl jen 324 ms; ten však nesmí zastoupit pomalejší operaci načtení plánu. Maximální odezva při třech operátorech dosáhla 4 570 ms a maximální odezva uložení 4 470 ms. Není tedy správné tvrdit, že všechny požadavky vždy skončily do dvou sekund.

Diagnostika zachytila při třech operátorech tři interní P2034, ale související HTTP požadavky nakonec uspěly. Při pěti operátorech se kromě interních P2034 objevilo P2028 u jediného neúspěšného uložení. P2034 označuje transakční konflikt nebo deadlock. P2028 je obecná chyba transakčního API, z uloženého kódu samotného nelze určit její přesnou podmínku. Interní zachycené výjimky nejsou další samostatné neúspěšné HTTP požadavky.

Nový test má stejný kontrolní součet lockfilu jako předchozí uživatelské SQL běhy. Změnily se ale souběh, prodleva i datová sada z 200 na 50 kontrol. Lepší výsledek proto není důkazem optimalizace aplikace ani přímým srovnáním při stejné zátěži. Jedná se o jiné provozní podmínky, které lépe odpovídají upřesněnému očekávání.

![Odezvy při profilu jednotek uživatelů](sql-realny-provoz.png)

Původní intenzivní měření je uloženo v `results/sql/sql-load.json`. Jeho duplicitní kopie nepředstavuje další nezávislé opakování. Samostatný provozní profil s rozšířenou diagnostikou je uložen v `results/sql-realistic/sql-load-diagnostic.json`. Protokol vychází z jednoho průchodu každou úrovní, nikoli z více nezávislých opakování nebo dlouhodobého zatěžování.

## Závěr a další postup

Větší riziko představují rozsáhlé exporty: synchronní tvorba XML a komprese běží ve vlákně obsluhy API. Náročná agregace a export mohou ovlivnit i jiné požadavky. Node dokumentace upozorňuje, že dlouhá synchronní práce blokuje event loop.

Pro upřesněné očekávání jednotek uživatelů je rozhodující samostatný profil s delší prodlevou: při 1–3 operátorech proběhlo všech 330 HTTP požadavků úspěšně. Při pěti zůstalo jedno selhání. Původní intenzivní běhy se zachovávají jako zjištění omezení; nelze je vydávat za úspěšné, ale kapacita pro 10 nebo 20 operátorů není podle upřesnění uživatele cílem běžného provozu. Ověření v tomto rozsahu lze popsat v práci bez dalších měření, pokud jsou zachovány uvedené hranice závěru.

## Metodické zdroje

- Microsoft. *Transaction locking and row versioning guide*. https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide?view=sql-server-ver17
- Prisma. *Transactions and batch queries – Prisma ORM v6*. https://www.prisma.io/docs/orm/v6/prisma-client/queries/transactions

- Grafana Labs. *Open and closed models*. https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/ — rozlišení modelů zátěže; zde je měření implementováno vlastními skripty Node, k6 se nespouštělo.
- Google. *Web Vitals*. https://web.dev/articles/vitals — význam LCP, INP, CLS a rozdíl laboratorních pomocných hodnot a hodnocení uživatelského provozu.
- Node.js. *Don't Block the Event Loop (or the Worker Pool)*. https://nodejs.org/learn/asynchronous-work/dont-block-the-event-loop — vliv synchronní práce na odezvu služby.
