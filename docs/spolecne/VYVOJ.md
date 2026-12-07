# Vývojové prostředí

Projekt používá Node.js 24, npm workspaces, Prisma 6.19.3 a SQL Server/Azure SQL. Doporučené prostředí je VS Code s Dev Containers a Dockerem. Lokální SQL profil je určen pro x86-64; na Apple Silicon se použije dosažitelný vzdálený SQL Server nebo Azure SQL. Aplikační kontejner může používat architekturu hostitele.

## Konfigurace

V kořeni `bps-system` se z `.env.example` vytvoří vlastní `.env`. Pro smazatelnou testovací databázi slouží `.env.test` podle `.env.test.example`. Tajné hodnoty nepatří do Gitu. `DATABASE_URL` označuje vývojovou DB a `SHADOW_DATABASE_URL` jinou zahoditelnou DB. Azure SQL používá ověřený TLS certifikát (`encrypt=true;trustServerCertificate=false`). Pro lokální Developer SQL může být `trustServerCertificate=true`. Heslo se speciálními znaky v SQL URL je uzavřeno v `{...}`.

Před migrací se zkontroluje server, databáze a úplné názvy aplikovaných migrací. Platí postup v [DATABAZE.md](DATABAZE.md).

## Lokální SQL na Ubuntu x86-64

V hostitelském terminálu v kořeni stejného projektu:

```bash
docker compose --profile local-sql up -d --wait sql
docker compose --profile local-sql exec -T sql sh -c 'SQLCMDPASSWORD="$MSSQL_SA_PASSWORD" /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C -b' < scripts/init-local.sql
```

`MSSQL_SA_PASSWORD` musí být nastaveno podle lokální konfigurace. Inicializační skript připraví `bps_dev`, `bps_shadow` a `bps_test` na vyhrazeném vývojovém serveru. Účet `sa` se používá pouze v izolovaném vývoji. Z aplikačního kontejneru je databázový host `sql:1433`, z Ubuntu a DBeaveru `localhost:1433`. Hostitelský systém proto nemusí znát DNS jméno `sql`.

## Dev Container a aplikace

Otevře se kořen projektu ve VS Code a zvolí **Dev Containers: Reopen in Container**. Vytvoření kontejneru automaticky provede `npm ci` a `npm run db:generate`. Při ruční nové instalaci nebo nejistém stavu se v kontejneru spustí:

```bash
npm ci
npm run db:generate
env -u DATABASE_URL node --env-file=.env ./node_modules/prisma/build/index.js migrate status
env -u DATABASE_URL node --env-file=.env ./node_modules/prisma/build/index.js migrate deploy
npm run dev
```

Web má výchozí port 5173, API 3000 podle `.env`. VS Code porty předává hostiteli. Přístup do agend vyžaduje správnou registraci a uživatele Entra; viz [ENTRA_SETUP.md](ENTRA_SETUP.md). Bez Dev Containeru se používají stejné npm příkazy, ale SQL URL musí být dosažitelná z hostitele.

Prisma klient se generuje podle schématu. Chyby typu chybějící `InspectionInclude`, `DeviceReading` nebo desítky následných TypeScript chyb po `npm ci` mohou znamenat, že tento krok chybí. `db:generate` neprovádí reset ani migraci.

## První správce

Na nové DB po aplikaci migrací a sestavení, s oprávněnou deployment identitou:

```bash
npm run build
BOOTSTRAP_TENANT_ID='<tenant GUID>' BOOTSTRAP_OBJECT_ID='<object GUID správce>' npm run bootstrap
```

Object ID označuje uživatelský objekt, nikoli e-mail nebo registraci aplikace. Bootstrap je jednorázový a není veřejným endpointem. Při aktualizaci existující DB se neopakuje.

## Změny schématu a API

Hotové migrace aplikuje `migrate deploy`. Nová vývojová změna se vytváří přes `npm run db:migrate -- --name popis_zmeny` s oddělenou shadow DB. Na sdílených datech se nepoužívá reset ani `db push`. Po změně HTTP rozhraní se spustí `npm run api:generate` a uloží se kontrakt i klient.

## Obsazený port 1433 nebo starší SQL kontejner

Nejprve se na hostiteli zobrazí skutečný stav:

```bash
docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
docker compose --profile local-sql ps -a
```

Stav `Created` neznamená běžící databázi. Změna názvu Compose projektu může vytvořit nový SQL volume, zatímco data zůstávají ve starém. Pokud je správná DB ve starém `bps-development-sql-1`, lze jej spustit příkazem `docker start bps-development-sql-1`. Po potvrzení, že jde o požadovanou databázi, jej lze připojit do sítě aplikace:

```bash
docker network connect --alias sql bps-i4-development_default bps-development-sql-1
```

To platí pouze tehdy, když alias `sql` v této síti nepoužívá jiný server. Nespouštějí se současně dva kontejnery publikující stejný port 1433. Běžné spuštění nevyžaduje `down -v`, které by mazalo volume. Při chybě se zkontroluje `docker logs --tail 80 <nazev-sql-kontejneru>` a cílová DB dříve, než se spustí migrace.

## Úpravy rozhraní a testy

Pro změnu TSX, CSS nebo testovacího scénáře není potřeba rebuild kontejneru. Grafické testy mají vlastní syntetická data a nepotřebují běžící SQL. Přípravu Chromia, systémových knihoven a postup při chybě sudo popisuje [TESTOVANI.md](TESTOVANI.md). Nově vytvořený kontejner nemusí obsahovat dříve stažený prohlížeč.
