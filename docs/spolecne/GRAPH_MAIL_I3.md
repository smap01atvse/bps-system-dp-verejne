# E-mailová oznámení přes Microsoft Graph

Příjemci se vybírají z aktivních vedoucích příslušné BPS a administrátorů. Před odesláním se znovu kontrolují aktuální oprávnění. Adresa se při každém pokusu načte ze `/users/{objectId}?$select=id,mail` v tenantovi MAIL_TENANT_ID. Není nutné ukládat adresy do User ani spravovat seznam v .env. Nedochází k doplňování e-mailů do starých reportů: historický snímek performerEmail má jiný význam.

## Nastavení

1. V Entra vytvořit samostatnou důvěrnou aplikaci BPS Notifications ve stejném tenantovi jako uživatelé BPS.
2. Přidat Microsoft Graph **Application permissions** Mail.Send a User.Read.All a udělit souhlas správce. User.Read.All je pro app-only GET uživatele podle oficiální dokumentace. Read oprávnění na schránky není potřeba. Odesílací oprávnění omezit správcem Exchange na určenou schránku.
3. Vytvořit klientský tajný kód a bezpečně uložit jeho hodnotu, nikoli ID. Registrace SPA nesmí dostat serverový secret.
4. Do prostředí serverového workeru doplnit:

```dotenv
MAIL_TENANT_ID=UUID-STEJNEHO-TENANTU-JAKO-ENTRA_TENANT_ID
MAIL_CLIENT_ID=UUID-APLIKACE-BPS-NOTIFICATIONS
MAIL_CLIENT_SECRET=HODNOTA-TAJNEHO-KODU
MAIL_SENDER=existujici-schranka@vase-domena.cz
```

U oprávněných uživatelů musí být v Entra správně vyplněn atribut mail. Zadané objectId musí být ID daného uživatelského objektu ve stejném tenantovi. Nezaměňovat jej s ID registrace aplikace. U chybějící adresy worker nic neodešle. UPN se automaticky nepoužívá jako náhradní adresa.

## Sestavení a spuštění

Z kořene aktuálního projektu:

```bash
npm ci
npm run db:generate
npm run build
env -u DATABASE_URL npm run notifications:once
```

Poslední příkaz používá .env v kořeni. Pokud produkční konfigurace zůstala ve dříve nastaveném runtime.env, ze skutečného kořene nasazeného projektu použít přímo:

```bash
env -u DATABASE_URL node --env-file="$HOME/.config/bps/runtime.env" apps/api/dist/src/service/dispatch.js
```

Aktuální kumulativní vydání používá schéma 014. Pracovní databázi neresetovat. V development režimu se připouští místní vývojový SQL účet, stejně jako při spuštění API. V production režimu zůstává kontrola omezeného bps_runtime povinná. Bezpečnostní kontrolu neobcházet změnou NODE_ENV na produkční VM.

Výstup notification_dispatch obsahuje processed, accepted, failed, suppressed a failureCodes. ACCEPTED znamená přijetí požadavku Graphem, nikoli ověřené doručení. Failed > 0 nastaví nenulový návratový kód. Pokusy se opakují s odstupem nejvýše pětkrát. Každý neúspěšný pokus zůstává v historii. Ověření musí zahrnout skutečnou schránku pro potvrzenou závažnou závadu i pro výsledek servisní inspekce.

## Diagnostika bez zveřejnění tajných údajů

| Kód nebo krok | Význam a kontrola |
|---|---|
| APPLICATION_CONFIG | NODE_ENV, DATABASE_URL a jeho TLS, případně povinné produkční Entra nastavení. |
| MAIL_CONFIG_INVALID:... | Vyjmenované proměnné chybí nebo mají nesprávný formát. Výpis neobsahuje jejich hodnoty. |
| DATABASE_IDENTITY | Produkční runtime práva nebo schéma neodpovídají; prověřit granty a migrace. |
| MAIL_AUTH_HTTP_400 / 401 | Tenant, client ID, hodnota či platnost secretu, souhlas správce. |
| MAIL_DIRECTORY_HTTP_403 | Chybějící User.Read.All Application permission nebo souhlas správce. |
| MAIL_DIRECTORY_HTTP_404 | Uživatelský objectId v tomto tenantovi neexistuje. |
| MAIL_RECIPIENT_TENANT_MISMATCH | Uživatel pochází z jiného tenantu než konfigurace workeru. |
| MAIL_RECIPIENT_ADDRESS_MISSING | Atribut mail chybí nebo nemá platný formát. |
| MAIL_HTTP_403 | Mail.Send nebo přístup k odesílací schránce nejsou povoleny. |
| MAIL_HTTP_404 | Prověřit existenci a dostupnost odesílací schránky. |
| MAIL_TRANSPORT_FAILED | Síť, timeout či neočekávaná odpověď; nepředávat raw odpovědi s tokeny. |

Přesný kód HTTP sám nemusí určit jedinou příčinu. Pokud processed=0, ověřit existenci čekajících událostí a čas dalšího pokusu; nové události vznikají potvrzením závažné závady nebo novou servisní inspekcí. Neopakovat již přijaté zprávy ručním přepisem historie.

Čtecí dotaz v DBeaveru na správné databázi:

```sql
SELECT TOP (30) id, kind, state, attempts, lastError, nextAttemptAt
FROM dbo.NotificationDelivery
ORDER BY createdAt DESC;
```

Pro pravidelný provoz je nutné plánované spouštění tohoto workeru, například systemd timerem jednou za minutu pod stejným omezeným účtem a s explicitní cestou runtime.env. Samotné npm run dev ani přihlášení do aplikace frontu nezpracují. Před zapnutím pravidelného běhu dokončit jednorázovou zkoušku doručení. V I4 nastavit také `APP_PUBLIC_URL` na veřejný origin webu pro odkazy na report a servisní inspekci. Pilotní zkoušky potvrzují skutečné doručování. Výsledky testů a návod k jejich opakování jsou v [TESTOVANI.md](TESTOVANI.md).

## Zdroje

- https://learn.microsoft.com/en-us/graph/api/user-get?view=graph-rest-1.0
- https://learn.microsoft.com/en-us/graph/api/user-sendmail?view=graph-rest-1.0
- https://learn.microsoft.com/en-us/graph/permissions-reference

## Události a podoba zpráv

| Událost | Kdy vzniká | Příjemci |
|---|---|---|
| `MAJOR_FAULT` | Při potvrzení závažné závady vyžadující servis v hodnocení reportu | Aktivní oprávnění vedoucí příslušné BPS a administrátoři |
| Servisní inspekce | Při odeslání servisní inspekce | Aktivní oprávnění vedoucí příslušné BPS a administrátoři |

Přesné sestavení událostí zajišťuje `apps/api/src/service/report-service.ts`, výběr příjemců a přenos `notifications.ts`. Odeslání je asynchronní: událost čeká na nejbližší spuštění workeru a případné opakování. Běžná mírná závada, každé uložení konceptu nebo zveřejnění sdělení nejsou samy o sobě těmito e-mailovými událostmi.

Šablona je v `apps/api/src/service/mail-template.ts`. Předmět má podobu `BPS – Závažná závada – <název BPS>` nebo `BPS – Odeslána servisní inspekce – <název BPS>`. Tělo obsahuje název stanice, identifikátor zdrojového reportu či inspekce, místní čas události a souhrn. Při nakonfigurovaném `APP_PUBLIC_URL` přidává odkaz Otevřít v aplikaci BPS. Zobrazení cílového záznamu nadále vyžaduje přihlášení a oprávnění.
