# Kontroly bioplynových stanic – Evidence a provádění kontrol

Zdrojový projekt `bps-system` k diplomové práci **Softwarové řešení pro podporu kontroly bioplynových stanic** (FIS VŠE, 2026). Aplikace vznikla pro potřeby společnosti EFG. Klient používá React a Vite, API NestJS a TypeScript, databázovou vrstvu Prisma ORM 6.19.3 a SQL Server / Azure SQL.

## Rozsah této verze

Přiřazování okruhů, denní plán, kontrolní formuláře, odečty motohodin, odeslání reportů, historie a řízení přístupu.

Období iterace podle harmonogramu práce: 22. 6.–14. 7. 2026. Databázové schéma obsahuje migrace 001–011; poslední má identifikátor `202607090011_future_task_version_correction`. Jejich úplné názvy a kontrolní součty jsou v [migrační evidenci](docs/verification/migrace.csv).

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

Prohlížečové testy používají syntetická data. SQL integrační a upgrade testy vyžadují samostatnou zahoditelnou databázi `bps_test` a oprávnění vytvořit dočasnou upgrade databázi. Připravte `.env.test` ručně podle vývojové příručky (samostatná URL pro `bps_test`). Následující příkaz testovací databázi resetuje; nikdy jej nepoužívejte nad pracovními nebo provozními daty.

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

## Dokumentace

- [Rozcestník dokumentace](docs/README.md) a [popis iterace I1](docs/iterace/I1/README.md).
- [Architektura](docs/spolecne/ARCHITEKTURA.md), [databáze](docs/spolecne/DATABAZE.md), [bezpečnost](docs/spolecne/BEZPECNOST.md) a [uživatelská příručka](docs/spolecne/UZIVATELSKA_PRIRUCKA.md).
- [Nasazení](docs/spolecne/NASAZENI.md), [obnova](docs/spolecne/OBNOVA.md), [výsledky technických zkoušek](docs/verification/README.md) a [uživatelské ověření](docs/acceptance/README.md).

Konfigurační soubory s hesly, tokeny a skutečnými připojovacími řetězci se do repozitáře neukládají.
