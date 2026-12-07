# Ověření nasazení – 6. 12. 2026

Kontrola proběhla na virtuálním serveru EFG s Ubuntu a Azure SQL. Níže je souhrn diagnostických výstupů, nikoli návod k novému nasazení. Konfigurační šablony v `deploy/ubuntu/` představují obecnou instalační variantu.

| Oblast | Zjištění |
|---|---|
| API | Proces Node.js naslouchal na `127.0.0.1:3400`. Lokální GET `/api/health/live` vrátil HTTP 200 a `{"status":"ok"}`. |
| Web | nginx poskytoval statický klient z `/var/www/bps`; adresář není symbolický odkaz. Obsahoval `index.html`, `assets/`, `icons/`, `redirect.html`, `engineering.svg` a `sw.js`. |
| Správa procesu | PM2 evidoval `bps-api` ve stavu online, režim fork, Node.js 24.22.3 a `NODE_ENV=production`. Spouštěcí soubor byl `ops/pm2-entry.cjs` s argumentem `api`; Konfigurace PM2 a spouštěcí skript jsou součástí předávaných zdrojů v souborech `ecosystem.config.cjs` a `ops/pm2-entry.cjs`. Soubor obsahující provozní proměnné prostředí není z bezpečnostních důvodů přiložen. Nástroj PM2 byl dostupný přes `nvm exec 22.20.0 pm2`. Jeho systemd služba byla aktivní. |
| Workery | Autor potvrdil spuštění workerů oznámení a SharePointu. Nebyly evidovány jako samostatné procesy PM2. Přesná konfigurace časovačů ani obnova po restartu nebyly předloženy. |
| Databáze | Existuje role `bps_runtime` s členem `bps_app`. Role má SELECT na schématu dbo, DENY ALTER na schématu a kombinaci GRANT/DENY na jednotlivých objektech. Přístup k `_prisma_migrations` a přepis či mazání `AuditEvent` jsou explicitně zakázány. |
| Záloha klienta | Vedle `/var/www/bps` existoval adresář `bps-backup-20260830-070636`. Jeho název sám nepotvrzuje datum vytvoření ani automatické zálohování. |
| nginx | `nginx -t` uspělo s varováním o konfliktním výchozím názvu `_` na portu 80. BPS proxy směřovala na port 3400. Pro API bylo nakonfigurováno 10 požadavků/s na IP, burst 50, bez prodlevy a stav 429 při překročení limitu. Limit těla požadavku byl 512 KiB. |
| HTTPS | HEAD klienta a `/api/health/live` přes HTTPS vrátil HTTP/2 200. BPS virtuální server uváděl TLS 1.2/1.3 a `server_tokens off`. Podporované TLS protokoly nebyly samostatně zkoušeny. |

## Bezpečnostní hlavičky

Odpověď webu obsahovala HSTS (`max-age=31536000`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, CSP a Permissions-Policy s kamerou pro vlastní původ a zakázaným mikrofonem a geolokací. CSP povoluje potřebná spojení a rámce k `login.microsoftonline.com`. API vrací také identifikátor požadavku a `Cache-Control: no-store`. U veřejného API se některé hlavičky opakovaly (např. CSP, HSTS a X-Frame-Options); sjednocení je podnětem pro údržbu.

## Použité kontroly

```bash
sudo ss -ltnp | grep ':3400'
curl -i http://127.0.0.1:3400/api/health/live
sudo nginx -t
sudo nginx -T
ls -lah /var/www/bps/
readlink -f /var/www/bps
nvm exec 22.20.0 pm2 list
nvm exec 22.20.0 pm2 describe bps-api
systemctl list-units --type=service --all
```

Veřejné HTTPS odpovědi byly zkontrolovány pomocí `curl -sSI`. Databázová kontrola využila katalogy `sys.database_principals`, `sys.database_role_members` a `sys.database_permissions`.

## Hranice ověření

Databázové dotazy byly provedeny pod `dbo`, nikoli pod `bps_app`. Výpis doložil existenci a nastavení role, nikoli skutečnou identitu spojení API nebo úplná efektivní oprávnění k objektům všech iterací. Zobrazený výpis neobsahoval některá explicitní oprávnění novějších objektů; úplnost je potřeba ověřit samostatně proti `scripts/runtime-permissions.sql`. Nebyla provedena zkouška překročení limitu nginx, obnovy ze zálohy, penetrační test ani restart serveru. Přesný postup vydávání nových verzí není z diagnostiky znám.

Protokol neobsahuje připojovací řetězce, hesla, tokeny, osobní údaje ani IP adresy administrátorů.
