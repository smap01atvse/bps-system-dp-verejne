# Kontroly bioplynových stanic – Výsledná verze aplikace

Zdrojový projekt `bps-system` k diplomové práci **Softwarové řešení pro podporu kontroly bioplynových stanic** (FIS VŠE, 2026). Aplikace vznikla pro potřeby společnosti EFG. Klient používá React a Vite, API NestJS a TypeScript, databázovou vrstvu Prisma ORM 6.19.3 a SQL Server / Azure SQL.

## Rozsah této verze

Výsledná verze obsahuje funkce všech čtyř iterací, následné úpravy rozhraní a závěrečné ověření. V adresáři analytics je navíc samostatný experiment z kapitoly 7 diplomové práce.

Čtvrtá iterace je v práci vymezena obdobím 17.–28. 8. 2026. Závěrečné ověření v prosinci je popsáno samostatně. Databázové schéma obsahuje migrace 001–014; poslední má identifikátor `202608190014_reporting_notices_sharepoint`. Jejich úplné názvy a kontrolní součty jsou v [migrační evidenci](docs/verification/migrace.csv).

## První spuštění

Potřebujete Node.js 24, npm, SQL Server nebo Azure SQL. Doporučené prostředí je VS Code s Dev Containers a Dockerem. Na x86-64 lze použít lokální SQL Server; na Apple Silicon se použije vzdálená databáze.

1. Otevřete kořen projektu (`bps-system`). Připravte `.env` podle `.env.example` s vlastní vývojovou databází, nikoli produkčními údaji. Nastavte také registraci Microsoft Entra ID podle [návodu](docs/spolecne/ENTRA_SETUP.md), aby bylo možné otevřít chráněné agendy.
2. Připravte databázi a vývojové prostředí podle [vývojové příručky](docs/spolecne/VYVOJ.md). Před aplikací migrací ověřte cílový server a databázi.
3. V připraveném prostředí spusťte:

```bash
npm ci
npm run db:generate
env -u DATABASE_URL node --env-file=.env ./node_modules/prisma/build/index.js migrate deploy
npm run dev
```

Web je ve vývoji dostupný na portu 5173. Na nové databázi je potřeba jednorázově založit prvního správce podle vývojové příručky. Pro sdílené nebo provozní databáze nepoužívejte reset ani `db push`.

## Testování

Z kořene projektu:

```bash
npm ci
npm run db:generate
npm run typecheck
npm run lint
npm test
npm run build
npm run test:operations
npx playwright install chromium
npm run test:browser
```

Prohlížečové testy používají syntetická data. SQL integrační a upgrade testy vyžadují samostatnou zahoditelnou databázi `bps_test` a oprávnění vytvořit dočasnou upgrade databázi. Připravte `.env.test` podle `.env.test.example`. Následující příkaz testovací databázi resetuje; nikdy jej nepoužívejte nad pracovními nebo provozními daty.

```bash
env -u DATABASE_URL BPS_INTEGRATION_CONFIRM=fresh-isolated-db \
  node --env-file=.env.test ./scripts/test-isolated-sql.mjs
```

Podrobný postup, instalace systémových závislostí pro Chromium a zaznamenané výsledky jsou v [příručce testování](docs/spolecne/TESTOVANI.md). Nové běhy evidujte odděleně od již uložených výsledků.

## Struktura projektu

| Adresář | Obsah |
|---|---|
| `apps/api/` | Serverové API, doménové služby a serverové testy |
| `apps/web/` | Webové rozhraní, komponenty a klientské testy |
| `prisma/` | Databázové schéma a SQL migrace |
| `scripts/` | Vývojové, testovací a provozní nástroje |
| `tests/browser-visual/` | Prohlížečové scénáře a syntetická data |
| `deploy/` | Konfigurační šablony nasazení |
| `docs/` | Dokumentace, scénáře a výsledky ověřování |
| `.github/workflows/` | Konfigurace automatizovaných kontrol CI |
| `analytics/` | Analytický experiment, skripty a odvozené výsledky |

### Provozní konfigurace

Konfigurace procesu API spravovaného pomocí PM2 je uložena v souboru `ecosystem.config.cjs`. Spouštěcí skript `ops/pm2-entry.cjs` načítá provozní nastavení ze samostatného souboru mimo repozitář.

Adresář `ops/` dále obsahuje skript pro generování systemd služeb a časovačů workerů, skript pro kontrolu nastavení zálohování Azure SQL a automatizované testy provozní konfigurace. Testy lze pod Node.js 24 spustit příkazem `node --test ops/config.test.cjs` pod neprivilegovaným uživatelem.

## Dokumentace

- [Rozcestník dokumentace](docs/README.md) a [popis iterace I4](docs/iterace/I4/README.md).
- [Architektura](docs/spolecne/ARCHITEKTURA.md), [databáze](docs/spolecne/DATABAZE.md), [bezpečnost](docs/spolecne/BEZPECNOST.md) a [uživatelská příručka](docs/spolecne/UZIVATELSKA_PRIRUCKA.md).
- [Nasazení](docs/spolecne/NASAZENI.md), [obnova](docs/spolecne/OBNOVA.md), [výsledky technických zkoušek](docs/verification/README.md) a [uživatelské ověření](docs/acceptance/README.md).

## Závěrečné ověření

Akceptační scénáře z 2.–5. 12. 2026 jsou v [protokolu UAT](docs/acceptance/UAT_scenare.md); prohlížečová regrese z 6. 12. 2026 je zachycena v [ověření I4](docs/iterace/I4/OVERENI.md). [Kontrola skutečného nasazení](docs/deployment/overeni-nasazeni-2026-12-06.md) doplňuje obecné instalační šablony. Tato ověření navazují na pilotní iterace, nejsou další vývojovou iterací.

### Výkonnostní testy (kapitola 6.5)

[Postup měření a spuštění](docs/performance/README.md) a [výkonnostní protokol](docs/performance/BPS_vykonnostni_protokol.md) obsahují měření rozhraní, exportů a agregací a zátěž skutečného API nad izolovaným SQL Serverem. Skripty jsou v `docs/performance/performance-tests/`, výsledky v `docs/performance/results/`. Měření z 6. 12. 2026 neproběhlo na produkčním serveru ani na cílovém tabletu. Při provozním profilu 1–3 operátorů všechny HTTP požadavky uspěly; při pěti operátorech nastalo jedno selhání.

Pro laboratorní měření připravte závislosti projektu (`npm ci`, `npm run db:generate`, `npx playwright install chromium`) a z kořene spusťte:

```bash
python3 docs/performance/performance-tests/run-local.py \
  --project . --output ../bps-performance-local
```

SQL zátěž má [samostatný návod](docs/performance/performance-tests/README.md) včetně obou profilů. Spouští se jen na izolované, plně migrované `bps_test`. Nové výsledky ukládejte mimo dodaný protokol.

### Analýza provozních dat (kapitoly 4.5 a 7)

Samostatný experiment odhaduje stav příštího zaznamenaného výsledku kontroly pomocí logistické regrese. Byl dokončen 30. 11. 2026. Nejde o funkci nasazenou v aplikaci. Používá Python 3.12 a verze knihoven uvedené v [requirements.txt](analytics/requirements.txt).

Z kořene projektu lze modelovou část zopakovat bez provozní databáze:

```bash
cd analytics
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python reproduce_from_csv.py --results results
.venv/bin/python -m unittest -v test_analysis.py
```

Ve Windows použijte `.venv\Scripts\python.exe`. Úplné opakování extrakce vyžaduje původní kopii SQLite, která není v příloze. Postup, kontrolní součet této kopie a omezení interpretace jsou v [návodu experimentu](analytics/README.md). Protokol, datový slovník a odvozené výsledky jsou ve stejném adresáři. Odvozená provozní data nejsou automaticky určena k veřejnému šíření.

## Předání elektronické přílohy

[Popis větví a podkladů k příloze B](docs/PREDANI.md) uvádí mapování na diplomovou práci a postup přípravy repozitáře. Uvedené větve jsou samostatné předávané verze; konkrétní odkaz na GitHub a identifikátor commitu se doplní až po skutečném vytvoření repozitáře.

Konfigurační soubory s hesly, tokeny a skutečnými připojovacími řetězci se do repozitáře neukládají.
