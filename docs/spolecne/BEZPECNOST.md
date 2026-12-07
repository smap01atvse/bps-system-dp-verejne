# Bezpečnost a oprávnění

## Identita a autorizace

Microsoft Entra ID vydává přístupový token pro vlastní API. Server ověřuje podpis RS256, tenant, issuer, audience, schválenou SPA, delegovaný scope a časové claims. Přístup vyžaduje aktivní účet v DB; účty se spojují podle tenant ID a object ID, nikoli podle e-mailu. E-mail v reportu je volitelný historický snímek a neslouží k autorizaci. Pouze health endpointy jsou veřejné. Podrobné nastavení: [ENTRA_SETUP.md](ENTRA_SETUP.md).

Aplikace má pět globálních rolí (`OPERATOR`, `SUPERVISOR`, `TECHNICIAN`, `MANAGER`, `ADMIN`). Členství určuje dostupné BPS. Operátor pracuje s aktuálně přidělenými okruhy; vyšší role podléhají rozsahu stanice. Administrátor má globální rozsah. Ani globální role nenahrazuje pravidlo oprávněného vykonavatele. API kontroluje oprávnění u konkrétních objektů a nepovoluje eskalaci role jen změnou klientského požadavku. Poslední aktivní administrátor je chráněn proti odstranění oprávnění.

## Opatření

| Oblast | Řešení |
|---|---|
| Vstupy | Striktní DTO, validace identifikátorů, verzí, stavů a hodnot; server určuje autora a čas |
| Databáze | Oddělené deployment/runtime účty, omezené granty, transakce, SQL omezení a audit |
| Přenos | HTTPS, ověřený TLS certifikát Azure SQL, bearer token, relativní `/api`, žádná plošná CORS konfigurace |
| Web | React textové vykreslení, CSP, ochrana framingu s výjimkou potřebného redirect bridge |
| HTTP | Limity těla a rychlosti dle konfigurace API/nginx, sanitizované chyby a request ID |
| QR | Ověření zařízení v rámci vlastního výkonu; statický štítek není nezpochybnitelným důkazem přítomnosti |
| Přílohy | Autorizované čtení, kontrola skutečného obrázku, JPEG bez metadat, privátní SQL uložení |
| Offline | Úložiště oddělené identitou, tokeny nejsou v IndexedDB, nové ověření při synchronizaci |
| Graph | Samostatná serverová tajemství, nejmenší potřebná oprávnění, ověření přístupu před přenosem |

## Provozní hranice

Při výpadku není možné zjistit nově odvolaná oprávnění; kontrolují se při připojení. Cache a formuláře mají platnost 24 hodin; maximálně 200 místních cache/formulářových záznamů na účet a 100 nevyřešených operací. Staré nepotvrzené operace se po 24 hodinách automaticky neodesílají. Odhlášení místní data maže, při nevyřešených záznamech žádá potvrzení. Používat osobní spravované zařízení. QR, kamera a service worker vyžadují odpovídající bezpečný kontext.

Logy mají obsahovat pouze potřebné technické údaje, ne tokeny, hesla, query parametry ani těla požadavků. Nastavit přístup, retenci a rotaci. Audit v DB uchovává změny a souvislost s request ID; jeho rozsah se řídí rolí. Veřejný repozitář nesmí obsahovat provozní data nebo interní konfiguraci. I u soukromého repozitáře je potřeba souhlas vlastníka dat a kontrola snímků a protokolů.

## Závislosti a testování

Používat lockfile, pravidelně spouštět `npm audit` a `npm audit --omit=dev`, vyhodnocovat dosažitelnost nálezů a po aktualizaci opakovat testy. Neprovádět slepé major aktualizace pomocí `npm audit fix --force`. Původní audity se v čase lišily, takže historický výsledek není současnou zárukou bezpečnosti. Současný lockfile ponechává Prisma 6.19.3 a explicitní overrides `deepmerge-ts` 8.0.0 a `effect` 3.22.1. Testovací identita a simulované API jsou omezeny na testovací infrastrukturu; neaktivovat je v produkci.

Výsledky funkčních a bezpečnostních scénářů uvádí [TESTOVANI.md](TESTOVANI.md). Při aktualizaci závislostí nebo změně oprávnění se příslušné zkoušky opakují.
