# Databáze

Schéma je v `prisma/schema.prisma`, fyzická omezení také v SQL migracích. Prisma schéma samo nezachycuje všechny CHECK podmínky, triggery a filtrované indexy, proto se při nasazení používá `migrate deploy`.

## Model a pravidla

BPS vymezuje provozní rozsah. Zařízení může mít lokaci, kontrola spojuje zařízení s okruhem. Identita kontroly je oddělena od účinné verze. Okruh má časové přiřazení vykonavatele. Denní výkon a kontrolní výskyt uchovávají provozní den podle časové zóny BPS; technické časové záznamy se ukládají v UTC.

Odeslaný report zachovává výsledky i potřebné údaje katalogu. Odečet motohodin má vlastní historii oprav. Audit a databázová omezení chrání dříve uložené záznamy. UUID je identifikátor; čas vzniku se zjišťuje z příslušného časového sloupce.

Fotografie jsou uloženy binárně v `FieldAttachment.content`, dokumentace odkazem v `DeviceDocument.url`. `DeviceVerification` eviduje ověření zařízení a `SyncReceipt` chrání opakované požadavky před duplicitou.

Hodnocení `ReportReview` je odděleno od původního výsledku. `ConfirmedFault` představuje potvrzenou závadu, `ServiceInspection` a položky uchovávají společné odeslání opravy. Události a pokusy o oznámení mají vlastní evidenci.

## Migrační řada

| Název | Datum v identifikátoru | Přírůstek |
|---|---|---|
| `202606230001_foundation` | 2026-06-23 | I1 |
| `202606260002_domain` | 2026-06-26 | I1 |
| `202606270003_assignment_history` | 2026-06-27 | I1 |
| `202606290004_task_identity` | 2026-06-29 | I1 |
| `202606290005_execution_start` | 2026-06-29 | I1 |
| `202606290006_reading_exceptions` | 2026-06-29 | I1 |
| `202606300007_execution_workflow` | 2026-06-30 | I1 |
| `202607020008_retained_reading` | 2026-07-02 | I1 |
| `202607060009_ui_catalog` | 2026-07-06 | I1 |
| `202607080010_schedule_exceptions` | 2026-07-08 | I1 |
| `202607090011_future_task_version_correction` | 2026-07-09 | I1 |
| `202607190012_fieldwork` | 2026-07-19 | I2 |
| `202608030013_report_service_inspections` | 2026-08-03 | I3 |

Na konci I3 obsahuje schéma 13 migrací. Datum uvedené v tabulce je součástí identifikátoru migrace. Přehled [migrací](../verification/migrace.csv) zahrnuje kontrolní součty.

## Aktualizace

```bash
env -u DATABASE_URL node --env-file=.env ./node_modules/prisma/build/index.js migrate status
env -u DATABASE_URL node --env-file=.env ./node_modules/prisma/build/index.js migrate deploy
```

Před aktualizací správce ověří cílovou DB, obnovitelnou zálohu a soulad již aplikovaných migrací s evidencí `_prisma_migrations`. Při nesouladu se nasazení zastaví a příčina se prověří na oddělené kopii DB. `db push` ani reset se na provozní data nepoužívají.

Úplné identifikátory migrací používané v `scripts/test-upgrade.mjs` musí odpovídat adresářům v `prisma/migrations`.
