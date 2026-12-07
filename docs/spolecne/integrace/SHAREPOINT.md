# SharePoint Servisní listy

Cílem je správcem určený SharePoint web, knihovna dokumentů a složka pro servisní listy. Konkrétní firemní adresu uchovávat v interní konfiguraci. Do stejné složky lze mapovat více BPS; obsah exportu vždy omezuje serverová autorizace a vybraná BPS. Soubor se odesílá až po výslovném stisknutí Odeslat na SharePoint; nevzniká automaticky při každém reportu. V Teamsech se objeví v propojené knihovně/složce podle konfigurace Teams.

## Jednorázové nastavení správcem Microsoft 365

1. Serverová důvěrná registrace aplikace v témže Entra tenantovi. Použij ideálně samostatnou aplikaci pro exportní službu. Do SPA nepatří žádný tajný klíč.
2. Graph **application** permission `Sites.Selected`, udělený souhlas správce.
3. Správce s odpovídajícími oprávněními přidělí této aplikaci `write` pouze na web Dokumenty. Samotný tenant consent nestačí. Grant se vytvoří administrátorským nástrojem pro správu SharePoint/Graph; runtime aplikaci nedávej `Sites.FullControl.All` jen kvůli přidělení jejího vlastního přístupu. Pro REST grant je tělo:

```json
{"roles":["write"],"grantedToIdentities":[{"application":{"id":"SP_CLIENT_ID","displayName":"BPS export"}}]}
```

Cíl administrátorského požadavku: `POST https://graph.microsoft.com/v1.0/sites/{site-id}/permissions`. Site ID lze zjistit administrátorským Graph dotazem `GET /sites/<tenant>.sharepoint.com:/sites/<web>`. Přidělení provádí správce; aplikace se neautorizuje sama.

4. Do serverového env doplň `SP_TENANT_ID`, `SP_CLIENT_ID`, `SP_CLIENT_SECRET`. Tajné hodnoty neposílej do chatu ani do repozitáře.
5. Z kořene projektu spusť čtecí diagnostiku:

```bash
node --env-file="$HOME/.config/bps/runtime.env" scripts/sharepoint-discover.mjs
```

Vrátí identifikátory knihovny a složky bez tajných hodnot. Přepiš výstupní `target` do mapy:

```dotenv
SP_TARGETS_JSON={"UUID_BPS_Z_APLIKACE":{"driveId":"VYSTUP_DRIVE_ID","folderId":"VYSTUP_FOLDER_ID"}}
```

UUID BPS není její název ani kód. Lze jej zjistit v API `/plants` nebo v databázi `Plant.id`. Po změně konfigurace restartuj API i naplánované služby.

## Ověření skutečného přenosu

V aplikaci jako manažer/administrátor vytvoř krátký export. Stiskni Odeslat na SharePoint. Potom:

```bash
node --env-file="$HOME/.config/bps/runtime.env" apps/api/dist/src/reporting/dispatch.js
```

Obnov přehled. Musí se zobrazit Uloženo na SharePointu a odkaz na skutečný soubor. Soubor stáhni ze SharePointu a otevři v Excelu. Ověř BPS, období a počet výsledků proti detailům reportů. Pro průkazný test porovnej SHA-256 staženého souboru s `ExportArtifact.sha256`. Otestuj také dočasné odpojení sítě a opakování workeru: stejný export nesmí vytvořit druhý soubor.

## Fronta a chyby

Fronta uchovává neměnný cíl a autora. Worker před přenosem znovu kontroluje aktivitu, roli, rozsah BPS, tenant a shodu konfigurace. Změna přístupu/cíle přenos zastaví jako SUPPRESSED. Nové odeslání pak vyžaduje nový export oprávněným uživatelem. Maximálně pět pokusů s odkladem; po pátém neúspěchu se automaticky nepokračuje. Po odstranění příčiny vytvoř nový export. Již uložený soubor nelze tímto postupem přepsat.

Jméno obsahuje UUID exportu. Upload session používá `conflictBehavior=fail`. Po nejisté odpovědi se ověří existující soubor včetně obsahu/SHA-256. Rozdílný vzdálený obsah vede k `SP_REMOTE_CONFLICT`; worker jej nepřepíše. Ukončené přenosy a pokusy se historicky nepřepisují. Při vypršení posledního pronájmu se zaznamená nejistý stav `SP_LAST_ATTEMPT_UNCERTAIN`; správce ověří složku před novým exportem.

`SP_AUTH_HTTP_401/403`: přihlašovací údaje nebo token. `SP_GRAPH_HTTP_403`: oprávnění webu. `SP_GRAPH_HTTP_404`: nesprávná/smazaná knihovna nebo složka. `SP_UPLOAD_HTTP_*`: odpověď úložiště. `SP_TRANSPORT_FAILED`: spojení či neplatná odpověď. Záměrně se nelogují tokeny a celá těla chyb Graphu.

V pilotu je potvrzen skutečný soubor ve složce Servisní listy v knihovně Dokumenty na webu Dokumenty; soubor lze stáhnout a otevřít v Excelu. Pro pravidelný chod jsou přiloženy `deploy/ubuntu/bps-sharepoint.service/.timer` a odpovídající jednotky notifications. Šablony předpokládají `/opt/bps/current`, uživatele `bps`, `/etc/bps/runtime.env`; přizpůsob je skutečnému nasazení, včetně oprávnění k env souboru. Obě služby lze spouštět nezávisle; chybějící konfigurace SharePointu neblokuje ruční stažení Excelu.

## Zdroje

Microsoft. Selected permissions overview. https://learn.microsoft.com/en-us/graph/permissions-selected-overview

Microsoft. Create upload session. https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession

Microsoft. Create permission for a site. https://learn.microsoft.com/en-us/graph/api/site-post-permissions

Pomůcka `scripts/sharepoint-discover.mjs` v dodaném projektu vyhledává konkrétní dohodnutý web Dokumenty a složku Servisní listy. Pro jiný SharePoint web se upraví také její pevně zadaný cíl; samotná změna názvu BPS nestačí.
