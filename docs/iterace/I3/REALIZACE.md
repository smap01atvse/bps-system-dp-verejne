# I3 – realizace

## Hodnocení reportu

Modal standardně zobrazuje Jen závady. Volba Všechny kontroly přidá výsledky Bez závady a INFO. U každé položky se převezme původní stav, hodnotitel může změnit posouzený stav, vybrat Nepotřebuje servis, Vlastní servis nebo Externí servis a vyplnit poznámku. Posouzení nepřepisuje původní výsledek.

## Servisní inspekce

Do pracovního servisního pohledu vstupují potvrzené závady vyžadující vlastní či externí servis. Poznámka z hodnocení je předvyplněna v poli poznámky k opravě. Výchozí volba Opraveno je Ne. Odeslání uloží společnou inspekci a stav každé oprávněné položky. Ano uzavírá případ, Ne ponechává závadu otevřenou a uchovává pokus.

Hlavní pohled Servisní inspekce slouží k práci se závadami. Stejnojmenná vnitřní záložka ve Správě provozu zobrazuje historii odeslaných inspekcí a souhrn Opraveno celkem. Obě místa mají jinou úlohu.

## Oznámení

Potvrzená závažná závada a odeslaná servisní inspekce vytvářejí událost pro e-mailový worker. Příjemci se vybírají podle aktivního přístupu; adresa se načítá z Microsoft Graph podle identity uživatele. Fronta eviduje přijetí a pokusy o odeslání. I4 doplňuje kontext a přímé odkazy.

## Související zdrojové soubory

Backend je v `apps/api/src/service/`, web v `apps/web/src/features/service/`. Šablona zprávy je v `apps/api/src/service/mail-template.ts`, přenos v `notifications.ts` a vstup workeru v `dispatch.ts`. Nastavení popisuje [společná příručka e-mailu](../../spolecne/GRAPH_MAIL_I3.md).

## Migrace přírůstku

| Název | Datum |
|---|---|
| `202608030013_report_service_inspections` | 2026-08-03 |

Při instalaci přírůstku se používá jeho kumulativní řada včetně předchozích změn. [Databázová příručka](../../spolecne/DATABAZE.md) uvádí úplné názvy a pravidla aktualizace.

[Zpět na I3](README.md)
