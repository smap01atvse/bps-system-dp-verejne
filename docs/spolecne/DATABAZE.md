# Databáze a integrita dat

Aktuální schéma je definováno v `prisma/schema.prisma`, fyzická omezení také v SQL souborech `prisma/migrations/*/migration.sql`. Prisma schéma samo nevystihuje všechny CHECK podmínky, triggery ani filtrované unikátní indexy. Z tohoto důvodu se pro nasazování používá historie migrací, nikoli `prisma db push`.

## Hlavní skupiny entit

| Oblast | Entity |
|---|---|
| Přístup | `Role`, `User`, `UserPlant`, `Bootstrap`, `AuditEvent` |
| Provozní katalog | `Plant`, `Location`, `Device`, `TaskGroup`, `TaskGroupAssignment` |
| Plánování | `Task`, `TaskVersion`, `TaskScheduleException` |
| Provádění | `DailyGroupExecution`, `TaskOccurrence`, `InspectionResult`, `DeviceReading`, `Inspection` |
| Práce v terénu | `DeviceVerification`, `FieldAttachment`, `DeviceDocument`, `SyncReceipt` |
| Závady a servis | `ReportReview`, `ConfirmedFault`, `ServiceInspection`, `ServiceInspectionItem`, `NotificationEvent`, `NotificationDelivery`, `NotificationAttempt` |
| Přehledy a integrace | `Notice`, `ExportArtifact`, `SharePointDelivery`, `SharePointAttempt` |

BPS vymezuje provozní rozsah. Zařízení může mít lokaci; kontrola spojuje zařízení s okruhem. Zobrazení okruh–zařízení–kontrola v denním plánu není samostatnou vlastnickou vazbou zařízení na jediný okruh. Stabilní identita kontroly je oddělena od časově účinné verze. Přiřazení okruhu má vlastní historii. Provozní den vychází z časové zóny BPS; technické časové záznamy se ukládají v UTC. Denní výkon je vázán na oprávněného vykonavatele. Odeslaná inspekce zachovává snímek skutečného výsledku.

## Ochrana historie

Výsledky, odečty, revize posouzení a servisní pokusy se nemají přepisovat dodatečnou změnou katalogu. Motohodiny mají autoritativní odečet a samostatnou opravu s důvodem. Zrušení konceptu nepřepisuje historii odečtu. Posouzení reportu je odděleno od původního výsledku. Synchronizační potvrzení a stabilní identifikátory požadavků chrání před opakovaným zápisem. Zápisy více servisních položek jsou atomické. Audit změn je chráněn SQL triggerem a omezenou runtime rolí.

## Přehled současných migrací

Datum v tabulce vychází z identifikátoru adresáře migrace. Nejde o záznam okamžiku aplikování změny v konkrétní databázi.

| Úplný název | Datum v identifikátoru | Iterace | Účel |
|---|---|---|---|
| `202606230001_foundation` | 23. 6. 2026 | I1 | Role, uživatelé, bootstrap, audit |
| `202606260002_domain` | 26. 6. 2026 | I1 | Doménový model a vazby |
| `202606270003_assignment_history` | 27. 6. 2026 | I1 | Historie přiřazení okruhů |
| `202606290004_task_identity` | 29. 6. 2026 | I1 | Identita a verze kontrol |
| `202606290005_execution_start` | 29. 6. 2026 | I1 | Zahájení výkonu |
| `202606290006_reading_exceptions` | 29. 6. 2026 | I1 | Výjimky odečtů |
| `202606300007_execution_workflow` | 30. 6. 2026 | I1 | Dokončení a odeslání |
| `202607020008_retained_reading` | 2. 7. 2026 | I1 | Zachovaný odečet |
| `202607060009_ui_catalog` | 6. 7. 2026 | I1 | Rozšíření katalogu a snímku reportu |
| `202607080010_schedule_exceptions` | 8. 7. 2026 | I1 | Výjimky plánování |
| `202607090011_future_task_version_correction` | 9. 7. 2026 | I1 | Oprava nepoužité budoucí definice |
| `202607190012_fieldwork` | 19. 7. 2026 | I2 | QR, fotografie, dokumentace a synchronizace |
| `202608030013_report_service_inspections` | 3. 8. 2026 | I3 | Hodnocení reportů, servis a oznámení |
| `202608190014_reporting_notices_sharepoint` | 19. 8. 2026 | I4 | Přehledy, sdělení a SharePoint |

### Nasazení migrací

Na nové databázi se aplikuje tato řada v pořadí 001–014. Na existující databázi se nejprve porovnají úplné názvy s evidencí Prisma. Příkazy se spouštějí v kořeni projektu s migračním připojením:

```bash
env -u DATABASE_URL node --env-file=.env ./node_modules/prisma/build/index.js migrate status
env -u DATABASE_URL node --env-file=.env ./node_modules/prisma/build/index.js migrate deploy
```

Před nasazením správce ověří obnovitelnou zálohu a soulad již aplikovaných migrací s evidencí `_prisma_migrations`. Při nesouladu se nasazení zastaví a příčina se prověří na oddělené kopii DB. Na databázi s provozními daty se nepoužívá reset. Nové změny již sdíleného schématu patří do nové migrace.

Úplný přehled 14 migrací a jejich kontrolní součty SHA-256 jsou v [verification/migrace.csv](../verification/migrace.csv). Upgrade skript `scripts/test-upgrade.mjs` používá identifikátory odpovídající adresářům v `prisma/migrations`.

## Historická provozní data

Současná migrace 014 neimportuje původní SQLite data. Případný import musí pracovat s konzistentní kopií, datovým slovníkem a mapováním identit, stavů, časů a příloh. Původní provozní záznamy nelze označit za nové QR ověřené výkony. Analytický experiment je zpracován samostatně v diplomové práci. Provedení importu není v tomto repozitáři doloženo. Před importem je nutné ověřit počty, vazby, významy a kontrolní součty příloh.

## Fotografie a exporty

`FieldAttachment.content` obsahuje binární obrazová data v SQL. Exportní soubor je uložen v `ExportArtifact.data`; externí dokumentace má odkaz v `DeviceDocument.url`. Záloha databáze tedy zahrnuje uložené fotografie a exporty, nikoli automaticky obsah externích dokumentů. UUID slouží jako identifikátor, datum vzniku se zobrazuje z příslušného časového sloupce.

Pro přípravu analýzy se používají skutečné provozní záznamy od 14. 7. 2026. Tento filtr se nesmí zaměnit s datem vytvoření DB nebo migrace. Jednorázový import historie je externí nástroj, ne nová obrazovka aplikace. V dodané SQLite kopii jsou obrazová data ve sloupci `Photos.Data` odstraněna; bez originálního zdroje je nelze obnovit. Chybějící fotografie se nesmějí nahradit umělým obsahem nebo označit za importované obrazové soubory.
