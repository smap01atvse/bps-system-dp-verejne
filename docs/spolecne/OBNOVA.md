# Záloha a obnova Azure SQL

Tato příručka popisuje obnovu Azure SQL do oddělené databáze a následnou kontrolu dat. Pro Azure SQL Database se používá PITR/LTR; lokální SQL Server má jiný způsob zálohování. Primární podklady: Microsoft Learn [recovery using backups](https://learn.microsoft.com/en-us/azure/azure-sql/database/recovery-using-backups?view=azuresql) a [az sql db restore](https://learn.microsoft.com/en-us/cli/azure/sql/db?view=azure-cli-lts#az-sql-db-restore).

## Předpoklady

Správce ověří skutečnou retenci, nejstarší dostupný restore point, redundanci záloh, oprávnění a cílové kapacity/náklady; nevypisovat předem odhadované RPO/RTO jako naměřené hodnoty. Cíl musí být nová `bps_restore_<identifikátor>` DB, nikdy zdroj/produkční jméno. Testovací aplikace není spojena s produkčními notifikacemi/integracemi. Migrace ani bootstrap se na obnovené DB nespouštějí před ověřením původního stavu.

PITR skript vytváří oddělenou DB na zvoleném logickém serveru; **nejde samo o sobě o síťově oddělený server**. Kopie obsahuje účty a data. Správce musí v cílové DB ihned odebrat `CONNECT` produkčnímu aplikačnímu uživateli (`DENY CONNECT TO [bps_app]`), použít zvláštní testovací účet, zkontrolovat firewall/privátní přístup a nepřipojit produkční API. Potřebuje-li organizace úplnou síťovou izolaci, musí správce předem zvolit podporovaný přesun/kopii do samostatného ověřovacího prostředí; tento krok není automaticky proveden tímto skriptem.

## Reprodukovatelný běh

1. Zaznamenat commit, zdroj/target, schválené osoby, UTC začátek a důvod. Pro srovnání přesných hashů pozastavit zápisy; v malém pilotním datasetu `node --env-file=/bezpečná/readonly.env scripts/recovery-snapshot.mjs capture recovery-records/baseline.json`. Soubor obsahuje počty/hash a migrační metadata, ne kopii obsahu kontrol. Velký dataset vyžaduje samostatně posouzený postup; čtecí serializovatelná transakce může blokovat zápisy.
2. Po zachycení a při stále pozastavených zápisech zvolit skutečně dostupný UTC restore point, zaznamenat jej a podle potřeby vyčkat na dostupnost zálohy. Srovnání na shodné počty/hash není platné, pokud mezi baseline a bodem obnovy přibyla data.
3. V přihlášené správcovské Azure CLI relaci nastavit `AZURE_RESOURCE_GROUP`, `AZURE_SQL_SERVER`, `AZURE_SQL_SOURCE_DB`, `AZURE_SQL_RESTORE_DB=bps_restore_<id>`, `AZURE_SQL_RESTORE_TIME=YYYY-MM-DDTHH:MM:SSZ` a `BPS_RESTORE_CONFIRM=create-isolated-copy`. Pak `bash scripts/restore-azure.sh`. Skript odmítá existující/nevhodný cíl a neprovádí mazání zdroje; chyba inventáře se nesmí zaměnit za neexistující cíl. Obnova vytváří nový databázový prostředek, který vyžaduje odpovídající oprávnění a kapacitu.
4. Zkontrolovat vytvoření, okamžitě izolovat oprávnění kopie podle výše uvedeného bodu, vytvořit nové ověřovací připojení s TLS/certifikátem. Potom `node --env-file=/bezpečná/restore.env scripts/recovery-snapshot.mjs verify recovery-records/baseline.json`. Skript ověřuje název cíle, počty/hash tabulek, dokončené migrace, základní vazby a zapnuté/důvěryhodné FK/CHECK/triggery. Selhání nevytvoří úspěšný výsledek.
5. V izolované instanci otevřít historickou inspekci s odečtem a korekcí, ověřit datum/autor/snapshot, READY/final neměnnost, audit a oprávnění. Nepouštět integrační sadu vyžadující prázdnou `bps_test` na obnovených provozních datech.
6. Zaznamenat skutečný konec, chyby, naměřenou dobu, ověřené počty a rozhodnutí. Kopii ponechat či odstranit jen po schválení vlastníkem; skript ji automaticky nemaže.

## Záznam obnovy

Ke každé obnově správce uloží zdroj a cíl, zvolený bod obnovy v UTC, použitou verzi aplikace, začátek a konec operace a výsledek kontroly dat. Připojí počty a kontrolní součty, kontrolu vazeb a oprávnění a případné zjištěné chyby. Záznam slouží k plánování dalších obnov a sledování skutečné doby návratu do provozu.
