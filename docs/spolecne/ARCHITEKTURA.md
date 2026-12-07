# Architektura systému

## Členění

Řešení je modulární monolit s odděleným webovým klientem a serverovým API. Obě části se sestavují samostatně, ale nasazují jako jedno kompatibilní vydání. Doménová pravidla a přístupová oprávnění jsou vynucována na serveru, nikoli pouze skrytím ovládacích prvků v prohlížeči.

```mermaid
flowchart TD
    U[Prohlížeč / tablet] -->|HTTPS| N[nginx]
    N -->|statické soubory| W[React / Vite]
    N -->|/api| A[NestJS API]
    A --> P[Prisma ORM]
    P --> D[(SQL Server / Azure SQL)]
    U <-->|přihlášení MSAL| E[Microsoft Entra ID]
    A -->|ověření tokenu| E
    M[Worker oznámení] --> D
    S[Worker exportů] --> D
    M --> G[Microsoft Graph]
    S --> G
    G --> SP[SharePoint / pošta]
```

Web používá React, TypeScript a Vite; autentizační komunikaci zajišťuje MSAL. Backend využívá NestJS a Prisma 6.19.3. Databázovým providerem současného projektu je `sqlserver`. Vývoj používá Node.js 24 a npm workspaces; přesné verze závislostí jsou v `package-lock.json`. V provozní variantě poskytuje nginx sestavený web a předává `/api` na neveřejný backend.

## Adresářová struktura

| Cesta | Úloha |
|---|---|
| `apps/api/src` | API, aplikační služby, autentizace, autorizace, transakce |
| `apps/web/src/app` | Sestavení pohledů a navigace |
| `apps/web/src/features` | Uživatelské obrazovky podle funkčních oblastí |
| `apps/web/src/shared` | Sdílené UI a klient API |
| `prisma/` | Schéma a SQL migrace |
| `apps/api/test`, `tests/browser-visual` | Unit, HTTP, SQL a prohlížečové testy |
| `scripts/` | Generování API, migrace, ověřování a provozní pomůcky |
| `deploy/ubuntu/` | Šablony systemd, nginx a konfigurace prostředí |
| `.devcontainer/`, `compose.yaml` | Vývojové prostředí |

## Funkční moduly

| Backend (`apps/api/src`) | Odpovědnost |
|---|---|
| `auth.ts`, `policy.ts`, `admin.ts`, `domain-context.ts` | Identita, uživatelé, role a členství BPS |
| `catalog.ts`, `assignment-range.ts` | Lokace, zařízení, okruhy a přiřazení |
| `tasks/` | Definice, verze, frekvence a výjimky plánování |
| `executions/`, `readings/`, `inspections/` | Výkon okruhu, výsledky, odečty a odeslané reporty |
| `fieldwork/` | QR, fotografie, dokumentace a synchronizace |
| `service/` | Hodnocení reportu, závady, servis, oznámení |
| `reporting/` | Přehledy, exporty, sdělení a SharePoint |
| `audit/`, `transaction.ts`, `runtime-identity.ts` | Audit, transakce a kontrola DB identity |

## Rozhraní a data

Kontrakt je v [openapi.json](../openapi.json). Při změně API se spouští `npm run api:generate`, který aktualizuje kontrakt i typovaný klient. CI kontroluje shodu vygenerovaných souborů. Validace vstupů a identita autora zápisu se řeší na API. Zápisy využívají očekávanou verzi záznamu; při souběhu se konflikt řeší načtením aktuálního stavu. Kritické změny a audit se zapisují transakčně.

Offline režim nezavádí druhý backend. IndexedDB uchovává rozepsaný formulář a nepotvrzený požadavek; server po obnovení spojení znovu ověří oprávnění a podmínky výkonu. Service worker slouží ke zpřístupnění statického shellu, nikoli k archivaci API odpovědí nebo přihlašovacích tokenů.

Oznámení a SharePoint zpracovávají samostatně spouštěné workery nad databázovou frontou. Jejich selhání se eviduje a nezaměňuje za úspěšný přenos. Přímé řízení technologických zařízení, SCADA a migrace starých provozních dat nejsou součástí aktuálního běhového řešení.

Podrobnosti: [databáze](DATABAZE.md), [bezpečnost](BEZPECNOST.md), [nasazení](NASAZENI.md).
