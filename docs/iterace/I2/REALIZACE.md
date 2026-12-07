# I2 – realizace

## Ověření zařízení a fotografie

Aktuální QR kód identifikuje zařízení v rámci oprávněného výkonu. Neplatný nebo již nahrazený štítek zařízení neodemkne. Kamera slouží ke skenování a pořízení kontrolního snímku; fotografie se připojí k výsledku a lze ji otevřít v reportu. Referenční fotografie a dokumentace pomáhají s orientací při kontrole.

## Výpadek spojení

IndexedDB uchovává rozepsaný formulář a nepotvrzený požadavek. Po návratu spojení se provede synchronizace a server znovu zkontroluje oprávnění i verzi. Identifikátor operace chrání před duplicitou. Pro zahájení výkonu a nové QR ověření je potřeba síť; fotografie se odesílají online.

## Uživatelské rozhraní

Úpravy navazují na návrh Pavlíny Kuricové: bílý panel s okrajem, výraznější QR ovládání, formulář s fotografiemi a přímější odeslání vyplněných okruhů. Po odeslání veškeré vlastní práce se zobrazuje závěrečná karta. Další grafické úpravy jsou ověřovány opakovanou regresí aktuálního vydání.

## Související zdrojové soubory

Terénní API je v `apps/api/src/fieldwork/`, webové komponenty a místní fronta v `apps/web/src/features/fieldwork/`. Provádění a odeslání navazuje na `features/executions/`. Fotografie jsou uloženy jako binární data `FieldAttachment.content`; dokumentace zařízení má odkaz v `DeviceDocument.url`.

## Migrace přírůstku

| Název | Datum |
|---|---|
| `202607190012_fieldwork` | 2026-07-19 |

Při instalaci přírůstku se používá jeho kumulativní řada včetně předchozích změn. [Databázová příručka](../../spolecne/DATABAZE.md) uvádí úplné názvy a pravidla aktualizace.

[Zpět na I2](README.md)
