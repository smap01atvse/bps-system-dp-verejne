# Nasazení a provoz

API a sestavený web se nasazují jako jedno vydání s odpovídajícím databázovým schématem. Na Ubuntu poskytuje nginx web přes HTTPS a předává `/api` na neveřejný backend. Výchozí šablony používají `/opt/bps/current`, účet bps, `/etc/bps/runtime.env` a `/usr/bin/node`. Cesty a port se přizpůsobí serveru; Node musí být verze 24.

## Aktualizace vydání

1. Připraví se konkrétní zdrojová revize a bezpečně uložená konfigurace. Webové VITE hodnoty jsou veřejné, serverová tajemství do nich nepatří.
2. Spustí se `npm ci`, `npm run db:generate` a `npm run build`. Před vydáním se provedou testy podle [TESTOVANI.md](TESTOVANI.md).
3. Správce zajistí bod obnovy, zastaví zápisy a ověří cíl migrací. Použije migrační účet, zkontroluje `migrate status` a provede `migrate deploy` podle [databázové příručky](DATABAZE.md).
4. Správce aplikuje `scripts/runtime-permissions.sql` a členství runtime účtu. Běžící API nepoužívá migrační účet ani db_owner. Bootstrap existujícího správce se neopakuje.
5. Upraví se `deploy/ubuntu/bps-api.service` a nginx šablona. Po nasazení se provede daemon-reload, restart API, kontrola `nginx -t` a reload nginx.

## Kontrola po spuštění

```bash
curl --fail https://<domena>/api/health/live
curl --fail https://<domena>/api/health/ready
sudo systemctl status bps-api
sudo journalctl -u bps-api -n 100 --no-pager
```

Ověří se přihlášení, `/api/me`, správná BPS, vyplnění a odeslání reportu a historie. Readiness potvrzuje dostupnost DB, přejímka aplikace zahrnuje další pracovní scénáře. Sledují se chyby API, kapacita DB a platnost certifikátů. Do logů nepatří hesla ani tokeny.

Při kontrole se ověří také fyzická kamera, QR, fotografie a návrat spojení. Provoz musí používat HTTPS a oprávnění kamery.

## Pravidelné odesílání oznámení

Worker je jednorázový proces. Plánovač, například systemd timer, jej spouští pravidelně s runtime konfigurací. Jeho souběh a výsledky se sledují v evidenci pokusů. V této verzi I3 se nastavení plánovače připravuje samostatně; samotné API frontu neodesílá. Příkaz a nastavení jsou v [GRAPH_MAIL_I3.md](GRAPH_MAIL_I3.md).

Při návratu k předchozí verzi musí být web, API a schéma kompatibilní. DB se nevrací automaticky ani resetem. Postup obnovy popisuje [OBNOVA.md](OBNOVA.md).
