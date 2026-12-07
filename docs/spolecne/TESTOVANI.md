# Testování vydání I1

Testy se spouštějí v kořenovém adresáři příslušné verze projektu. Automatizované zkoušky ověřují pravidla aplikace, SQL integritu a webové ovládání; uživatelské scénáře ověřují použití v provozu. Výsledky přírůstků jsou v adresářích [iterací](../README.md).

## Příprava a běžné kontroly

```bash
npm ci
npm run db:generate
npm run typecheck
npm run lint
npm test
npm run build
npm run test:operations
npm run db:validate
```

Po změně API se navíc provede `npm run api:generate`. Instalace závislostí nenahrazuje generování Prisma klienta. Příkazy slouží k novému běhu; výsledky jednotlivých revizí se evidují odděleně.

## Prohlížečové testy

Uvnitř devcontaineru jako uživatel node, bez sudo:

```bash
npx playwright install chromium
npm run test:browser
```

Testovací frontend se spustí automaticky na portu 5190. Používá syntetická data a nepotřebuje běžící SQL ani `npm run dev`. Snímky jsou v `test-results/visual/`. Výchozí JSON výstup je v `docs/verification/ui-kuricova/browser-results.json`; nový běh nesmí být zaměněn s historickým výsledkem přírůstku.

Pokud chybí systémové knihovny, na hostitelském Ubuntu se z kořene projektu spustí:

```bash
docker compose exec -T -u root app node node_modules/playwright/cli.js install-deps chromium
```

Knihovny se tím instalují do služby app. Prohlížeč musí být stažený také pro uživatele node uvnitř stejného kontejneru. Rebuild může jeho cache odstranit. Pro změnu testů samotných není rebuild potřeba. V prostředí s grafickým displejem lze použít `npm run test:browser -- --headed` nebo `--ui`.

## Izolovaná SQL sada

`.env.test` musí označovat výhradně smazatelnou `bps_test`. Následující příkaz ji resetuje, aplikuje migrace a provede integraci i upgrade/rollback. Nejde o příkaz pro pracovní nebo provozní databázi.

```bash
set -o pipefail
env -u DATABASE_URL BPS_INTEGRATION_CONFIRM=fresh-isolated-db \
  node --env-file=.env.test ./scripts/test-isolated-sql.mjs \
  2>&1 | tee I1-sql-test.log
```

Upgrade vytváří další dočasnou DB `bps_upgrade_test_*`; testovací účet potřebuje právo ji vytvořit na vyhrazeném serveru. Úplné názvy migrací ve skriptu musí odpovídat adresářům daného zdroje. Očekává se kumulativní řada 001–011.

## Výsledky

Průběžné ověřování I1 spadá do období 22. 6.–14. 7. 2026. Technické výsledky a pracovní scénáře shrnuje [ověření I1](../iterace/I1/OVERENI.md), tabulkový přehled je v [průběžném testování](../verification/prubezne-testovani.csv). Počty patří konkrétním revizím a nesčítají se napříč běhy.
