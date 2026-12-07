# Vývojové prostředí I1

Používá se Node.js 24, npm, SQL Server/Azure SQL a doporučeně VS Code s Dev Containers. Na Ubuntu x86-64 lze využít lokální SQL kontejner. Na Apple Silicon se použije dosažitelný vzdálený SQL Server nebo Azure SQL; aplikační kontejner může běžet na architektuře hostitele.

## První spuštění

V kořeni projektu se vytvoří `.env` podle `.env.example`. `DATABASE_URL` označuje vývojovou databázi, `SHADOW_DATABASE_URL` jinou zahoditelnou databázi. Pro testy slouží `.env.test` s `bps_test`. Tajné hodnoty se neukládají do Gitu. U Azure SQL se ověřuje TLS certifikát; lokální Developer SQL může používat `trustServerCertificate=true`.

Na hostitelském Ubuntu se spustí databáze:

```bash
docker compose --profile local-sql up -d --wait sql
docker compose --profile local-sql exec -T sql sh -c 'SQLCMDPASSWORD="$MSSQL_SA_PASSWORD" /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C -b' < scripts/init-local.sql
```

Inicializace připravuje vývojové databáze. `sa` patří pouze do izolovaného vývoje. Z aplikačního kontejneru se používá host `sql:1433`, z Ubuntu nebo DBeaveru `localhost:1433`.

Ve VS Code se otevře kořen projektu a zvolí Reopen in Container. Uvnitř kontejneru:

```bash
npm ci
npm run db:generate
env -u DATABASE_URL node --env-file=.env ./node_modules/prisma/build/index.js migrate status
env -u DATABASE_URL node --env-file=.env ./node_modules/prisma/build/index.js migrate deploy
npm run dev
```

Před deploy se porovná migrační řada podle [databázové příručky](DATABAZE.md). Web používá port 5173, výchozí API 3000 podle konfigurace. Generování Prisma klienta je potřeba po čisté instalaci závislostí; neprovádí mazání ani změnu DB. Na nové DB se po sestavení jednorázově vytvoří správce:

```bash
npm run build
BOOTSTRAP_TENANT_ID='<tenant GUID>' BOOTSTRAP_OBJECT_ID='<object GUID správce>' npm run bootstrap
```

Object ID označuje uživatelský objekt, nikoli e-mail nebo aplikaci. Při aktualizaci se bootstrap neopakuje. Nastavení přihlášení je v [Entra příručce](ENTRA_SETUP.md).

## Běžná práce

Po změně API se spustí `npm run api:generate`. Hotové migrace aplikuje `migrate deploy`; nové se připravují pomocí `npm run db:migrate -- --name popis_zmeny` s oddělenou shadow DB. Změny TSX, CSS a testů nepotřebují rebuild kontejneru.

Při potížích s SQL se zkontroluje `docker compose --profile local-sql ps -a`. Stav Created neznamená běžící DB. Dva SQL kontejnery nemohou současně publikovat port 1433; před změnou se ověří, ve kterém volume jsou potřebná data. Pro běžný restart se nepoužívá `down -v`.

Testy a instalaci Chromia popisuje [TESTOVANI.md](TESTOVANI.md).
