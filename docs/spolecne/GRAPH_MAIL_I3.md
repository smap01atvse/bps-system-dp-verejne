# E-mailová oznámení I3

Událost vzniká při potvrzení závažné závady vyžadující servis a při odeslání servisní inspekce. Příjemci jsou aktivní oprávnění vedoucí příslušné BPS a administrátoři. Worker před pokusem znovu kontroluje oprávnění a přes Graph načítá aktuální atribut mail podle tenant ID a object ID. Seznam příjemců se nezadává pevně do `.env`.

## Konfigurace

Samostatná důvěrná aplikace používá Graph Application permissions Mail.Send a User.Read.All se souhlasem správce. Odesílací oprávnění se omezuje na určenou schránku. Do serverového prostředí patří:

```dotenv
MAIL_TENANT_ID=<tenant UUID>
MAIL_CLIENT_ID=<client UUID>
MAIL_CLIENT_SECRET=<hodnota tajneho kodu>
MAIL_SENDER=<odesilaci schranka>
```

SPA nepoužívá tento secret. Uživatel musí mít správný atribut mail ve stejném tenantovi. Chybějící adresa se automaticky nenahrazuje odhadem z přihlašovacího jména.

## Spuštění

Po sestavení aplikace v prostředí s vlastní `.env`:

```bash
env -u DATABASE_URL npm run notifications:once
```

Pro server s konfigurací mimo projekt:

```bash
env -u DATABASE_URL node --env-file=/etc/bps/runtime.env apps/api/dist/src/service/dispatch.js
```

Pravidelný běh nastavuje plánovač. Samotné API nebo přihlášení uživatele frontu nezpracuje. Výsledek přenosu a pokusy jsou v databázi. Přijetí požadavku Graphem a doručení do schránky jsou různé kroky; pilotní test ověřuje i skutečnou schránku.

## Zpráva a diagnostika

V této I3 sestavuje zprávu `apps/api/src/service/notifications.ts`; vstup workeru je `dispatch.ts`. Rozšířený provozní kontext a přímé odkazy jsou navazující úpravou. Při chybě se zkontroluje konfigurace, platnost secretu, oprávnění adresáře a schránky, atribut mail a poslední stav pokusu. Do výpisů nepatří tokeny ani celé prostředí.

Po původním problému s doručováním je funkčnost e-mailů úspěšně ověřena. Výsledky jsou v [ověření I3](../iterace/I3/OVERENI.md).
