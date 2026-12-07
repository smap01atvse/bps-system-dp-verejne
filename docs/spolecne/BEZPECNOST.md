# Bezpečnost a oprávnění

API ověřuje podpis a platnost přístupového tokenu, tenant, audience, schválenou SPA a delegovaný scope. Identita uživatele se váže na tenant ID a object ID, nikoli e-mail. Přístup k agendám vyžaduje aktivní účet a odpovídající roli i členství BPS.

Aplikace rozlišuje Operátora, Vedoucího provozu, Servisního technika, Manažera a Administrátora. Administrátor má globální rozsah; vyšší provozní role pracují v povolených BPS. Vlastní výkon okruhu se řídí pravidlem přiděleného vykonavatele. Server kontroluje konkrétní objekty a chrání posledního aktivního administrátora.

## Ochrana dat

Vstupy se validují na API. Zápisy používají transakce, očekávanou verzi, SQL omezení a audit. Odeslané výsledky a opravy odečtů uchovávají historii. Runtime DB účet má omezená oprávnění, oddělená od migračního účtu. Produkce používá HTTPS a ověřené TLS připojení k SQL.

Konfigurace a tajné hodnoty se ukládají mimo Git. Závislosti se instalují podle lockfile; po změně se opakují testy a kontrola `npm audit`. Nevynucují se neověřené hlavní aktualizace přes audit fix --force. Prohlížečové testovací identity patří jen do testovacího prostředí.

QR je statický štítek, který lze zkopírovat. Server ověřuje oprávnění a zařízení v kontextu výkonu. Offline operace se znovu kontrolují po připojení; místní úložiště je oddělené identitou. Přílohy mají autorizované čtení a validaci obrazových dat.

Graph používá pouze serverové přihlašovací údaje. Worker před odesláním znovu kontroluje příjemce a přístup. Operátor může zapisovat servis pouze u mírných závad vlastních okruhů.

Nastavení přihlášení: [ENTRA_SETUP.md](ENTRA_SETUP.md). Výsledky zkoušek: [TESTOVANI.md](TESTOVANI.md).
