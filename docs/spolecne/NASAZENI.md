# Nasazení a provoz

Postup využívá šablony `deploy/ubuntu/` a `compose.runtime.yaml`. Doména, porty, cesty a účty se nastaví podle cílového serveru.

Konkrétní konfigurace používaná v EFG se od těchto šablon liší; je popsána v [protokolu z 6. 12. 2026](../deployment/overeni-nasazeni-2026-12-06.md). Následující postup je obecná varianta se systemd, nikoli popis skutečného vydávání na serveru EFG.

## Produkční uspořádání (obecná šablona)

Ubuntu VM poskytuje web přes nginx na jedné HTTPS doméně, API poslouchá na loopbacku (výchozí šablona 3000). SQL Server/Azure SQL je dosažitelný pouze potřebným aplikačním a správcovským prostředím. Oddělit deployment identitu (DDL) a runtime identitu (člen `bps_runtime`, bez `db_owner` a přístupu k migrační evidenci). Služby běží pod neprivilegovaným účtem `bps`. Tajné nastavení je mimo Git; vzor `deploy/ubuntu/runtime.env.example`.

## Příprava vydání

1. Vybrat konkrétní commit nebo označenou revizi. Připravit samostatný adresář `/opt/bps/releases/<revize>` a vlastní prostředí Node 24. Pro web build nastavit veřejné `VITE_ENTRA_*` podle registrace. Tajemství nepatří do VITE parametrů.
2. `npm ci`, `npm run db:generate`, `npm run api:generate`, `npm run build`. Alternativně využít `npm run release:prepare` podle jeho požadavků. Nezaměňovat přípravu vydání s dokončením testování. Uchovat odpovídající runtime závislosti a Prisma engine.
3. Před změnou DB potvrdit bod obnovy a zastavit zápisy a workery. Ověřit připojení deployment účtu, spustit `npm run db:deploy` a zopakovat deploy pro kontrolu. U aktuální řady se očekává 14 migrací; neprovádět reset. Ověřit `prisma migrate status`.
4. Správce znovu aplikuje celý `scripts/runtime-permissions.sql` a členství konkrétního runtime účtu v `bps_runtime`. Migrační účet nepatří do konfigurace běžící služby. U nové DB jednorázově vytvořit správce podle [VYVOJ.md](VYVOJ.md); existujícího správce zachovat.
5. Upravit a instalovat `deploy/ubuntu/bps-api.service` a `bps.conf.template`. Vzor systemd předpokládá `/usr/bin/node`, `/opt/bps/current`, uživatele `bps` a `/etc/bps/runtime.env`. Při použití nvm ověřit skutečnou absolutní cestu k Node 24. Soubor prostředí chránit (například root, 0600 pro systemd); při ručním spuštění použít oddělený bezpečný postup. Nakonfigurovat certifikát a DNS.
6. Přepnout symlink `/opt/bps/current` až po připravení kompatibilního webu a API. Spustit `sudo systemctl daemon-reload`, `sudo systemctl restart bps-api`, `sudo nginx -t` a po úspěchu `sudo systemctl reload nginx`.

## Kontrola po aktualizaci

```bash
curl --fail https://<domena>/api/health/live
curl --fail https://<domena>/api/health/ready
sudo systemctl status bps-api
sudo journalctl -u bps-api -n 100 --no-pager
```

Readiness ověřuje dostupnost DB, nikoli úplnou přejímku schématu. Ověřit přihlášení a `/api/me`, nepřihlášený požadavek, nepovolenou BPS, kontrolu s QR, odeslání reportu, servis, export a otevření odkazu. Zkontrolovat HTTPS, CSP a skutečné limity proxy. Do protokolu neukládat tokeny ani celé konfigurace.

Pro e-mail a SharePoint jsou přiloženy samostatné `bps-notifications.service/.timer` a `bps-sharepoint.service/.timer`. Po konfiguraci provést jednorázovou zkoušku, poté podle potřeby povolit časovače pomocí `systemctl enable --now`. Sledují se stavy fronty a poslední chyby. Samotné spuštění API workery nenahrazuje.

## Kontejnerová varianta

```bash
docker build --target api -t bps-api:local .
docker build --target web -t bps-web:local .
docker compose -f compose.runtime.yaml up --build
```

Před startem aplikovat migrace oddělenou identitou a nastavit požadované veřejné build parametry. Webový kontejner poskytuje HTTP na hostitelském portu 8080, backend se nepřístupňuje přímo. Pro cílový provoz zajistit HTTPS a bezpečnou konfiguraci. Dockerfile umožňuje sestavení kontejnerového obrazu. Provedení sestavení produkčního obrazu ani jeho bezpečnostní kontroly není doloženo.

## Návrat a údržba

Při chybě před novými zápisy lze vrátit kompatibilní binární vydání. Schéma se automaticky nevrací a nesmí se slepě aplikovat destruktivní SQL. Po zápisech posoudit opravnou migraci nebo kontrolovanou obnovu. Nastavit retenci logů, sledovat dostupnost, kapacitu DB (fotografie a exporty), fronty oznámení a pravidelně ověřovat obnovitelnost. Viz [OBNOVA.md](OBNOVA.md).
