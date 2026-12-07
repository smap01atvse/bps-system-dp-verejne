# I1 – realizace

## Datový model a pravidla

Model odděluje identitu kontroly od její časově účinné verze. Okruh má historii přiřazení a provozní den vychází z časové zóny BPS. Koncept, dokončený výkon a odeslaný report mají odlišná pravidla. Motohodiny jsou samostatným odečtem, případná oprava vytváří další záznam s důvodem. Audit a SQL omezení chrání historii.

## Pracovní postup

Uživatel se přihlásí a otevře svůj plán. Vybere okruh a kontrolu, vědomě zvolí stav a doplní hodnotu nebo komentář. INFO vyžaduje vysvětlení a zaznamenává důvod neprovedení fyzické kontroly. Povinné prázdné položky brání dokončení. Odeslaný report zachovává výsledky a údaje platné při výkonu.

## Související zdrojové soubory

| Oblast | Cesta v projektu |
|---|---|
| Identita a uživatelé | `apps/api/src/auth.ts`, `admin.ts`, `policy.ts` |
| Katalog a přiřazení | `apps/api/src/catalog.ts`, `assignment-range.ts` |
| Kontroly a provádění | `apps/api/src/tasks/`, `executions/` |
| Odečty a reporty | `apps/api/src/readings/`, `inspections/` |
| Web | `apps/web/src/features/tasks/`, `task-groups/`, `executions/`, `readings/` |

Cesty označují oblasti současného kumulativního zdroje, ve kterých je funkčnost udržována. Pro sestavení samotné I1 se používá její odpovídající zdrojové vydání.

## Migrace přírůstku

| Název | Datum |
|---|---|
| `202606230001_foundation` | 2026-06-23 |
| `202606260002_domain` | 2026-06-26 |
| `202606270003_assignment_history` | 2026-06-27 |
| `202606290004_task_identity` | 2026-06-29 |
| `202606290005_execution_start` | 2026-06-29 |
| `202606290006_reading_exceptions` | 2026-06-29 |
| `202606300007_execution_workflow` | 2026-06-30 |
| `202607020008_retained_reading` | 2026-07-02 |
| `202607060009_ui_catalog` | 2026-07-06 |
| `202607080010_schedule_exceptions` | 2026-07-08 |
| `202607090011_future_task_version_correction` | 2026-07-09 |

Při instalaci přírůstku se používá jeho kumulativní řada včetně předchozích změn. [Databázová příručka](../../spolecne/DATABAZE.md) uvádí úplné názvy a pravidla aktualizace.

[Zpět na I1](README.md)
