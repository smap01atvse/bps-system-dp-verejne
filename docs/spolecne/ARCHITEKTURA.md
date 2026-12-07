# Architektura I3

Aplikace je modulární monolit s odděleným webovým klientem a serverovým API. React a Vite zajišťují web, NestJS aplikační služby a Prisma přístup k SQL Serveru nebo Azure SQL. Projekt používá TypeScript, Node.js 24 a npm workspaces. Přihlášení zajišťuje Microsoft Entra ID přes MSAL; API ověřuje token a oprávnění u konkrétních dat.

Vydání I3 poskytuje provádění kontrol, QR a fotografie, hodnocení reportů, potvrzené závady, servisní inspekce a oznámení. Web a API se sestavují odděleně a nasazují společně s odpovídajícím schématem.

## Členění projektu

| Cesta | Úloha |
|---|---|
| `apps/api/src` | API, aplikační pravidla, autorizace a transakce |
| `apps/web/src/app` | Sestavení pohledů a navigace |
| `apps/web/src/features` | Obrazovky jednotlivých agend |
| `apps/web/src/shared` | Sdílené UI a klient API |
| `prisma` | Datový model a SQL migrace |
| `apps/api/test` | Jednotkové, HTTP a SQL testy |
| `tests/browser-visual` | Prohlížečové scénáře se syntetickými daty |
| `scripts` | Generování API, migrace a provozní pomůcky |
| `deploy/ubuntu` | Šablony nginx a API služby |

Prohlížeč komunikuje přes HTTPS s nginx. Ten poskytuje sestavené soubory webu a předává `/api` neveřejnému backendu. Doménová pravidla a přístup k BPS vynucuje server. Zápisy používají transakce a očekávanou verzi; konflikty se řeší načtením aktuálního stavu. Kontrakt je v [OpenAPI](../openapi.json).

## Práce bez spojení

IndexedDB uchovává rozepsané formuláře a nepotvrzené operace. Po připojení se znovu ověří oprávnění a zápis. Fotografie a nové ověření zařízení potřebují síť. Service worker zpřístupňuje statické soubory aplikace, ne databázovou zálohu.

## E-mailový worker

Oznámení čekají v databázové frontě. Samostatně spouštěný worker je předává Microsoft Graph a zaznamenává stav pokusů. Nastavení popisuje [e-mailová příručka](GRAPH_MAIL_I3.md).
