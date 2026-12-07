# Protokol akceptačních scénářů aplikace BPS

**Verze aplikace:** čtvrtá iterace  
**Datum provozního ověření:** 2.-5.12.2026  
**Prostředí ověření:** Produkční nasazení (Ubuntu + Azure SQL + Entra ID, sdílený tablet a desktopový prohlížeč)  
**Použité aplikační role:** Operátor (účty A a B), Vedoucí provozu, Servisní technik, Manažer a Administrátor.  

## Rozsah a způsob vyhodnocení

Tento protokol zachycuje výhradně ruční provozní ověření akceptačních scénářů na nasazené aplikaci pod reálnými uživatelskými účty.

| Označení | Význam |
| --- | --- |
| **PROVOZ – potvrzeno** | Chování bylo reálně ověřeno a potvrzeno ručním průchodem v provozním nasazení. |
| **NEVYHOVĚLO** | Scénář nebo krok nesplnil očekávaný výsledek. |

---

## UAT-01: Denní kontrola, hodnocení reportu a oprava závady

**Cíl:** Ověřit předání zjištěné závady od operátora přes hodnocení reportu až k servisnímu zásahu.

**Příprava:** Aktivní provoz a zařízení s platným QR štítkem. Účinné kontroly v přiřazeném okruhu pro daný den. Uživatelské účty `OPERATOR`, `SUPERVISOR` a `TECHNICIAN`. Aktivní příjemce oznámení (`SUPERVISOR` s přístupem k provozu nebo `ADMIN`).

| # | Role | Postup | Očekávaný výsledek | Doložený výsledek | Stav |
| --- | --- | --- | --- | --- | --- |
| 1 | Vedoucí | Zkontrolovat účinné kontroly, přiřadit dnešní okruh operátorovi a z pohledu operátora otevřít plán. | Operátor vidí přiřazený okruh; cizí přiřazení jej neopravňuje k vyplnění. | Okruh přiřazen a zobrazen v plánu operátora; cizí přiřazení je pro jiného uživatele nedostupné. | PROVOZ – potvrzeno |
| 2 | Operátor | Online naskenovat platný QR kód zařízení a zadat závažnou závadu s komentářem. | Platný štítek zařízení odemkne příslušné kontroly; neplatný nebo cizí štítek je odmítnut. | Platný QR štítek kontroly odemkl, neplatný štítek byl odmítnut; závažná závada s komentářem byla zapsána. | PROVOZ – potvrzeno |
| 3 | Operátor | Online přidat fotografii, uložit výsledek a fotografii znovu otevřít. | Fotografie se uloží k výsledku (komprese do 256 KiB) a lze ji zobrazit. | Fotografie byla pořízena, uložena k záznamu a úspěšně znovu otevřena. | PROVOZ – potvrzeno |
| 4 | Operátor | U jiné kontroly načteného okruhu vypnout síť, uložit výsledek bez nové fotografie, obnovit stránku a otevřít místní frontu. | Výsledek zůstane uložen lokálně jako koncept; aplikace nehlásí uložení na serveru. | Po vypnutí sítě a obnovení stránky zůstal výsledek v místní frontě prohlížeče; přidání nové fotografie offline nebylo povoleno. | PROVOZ – potvrzeno |
| 5 | Operátor | Obnovit síť, v místní frontě zvolit *Synchronizovat* a zkontrolovat uložený výsledek. | Odesílá se původní operace, položka zmizí z fronty a nedojde k duplicitnímu zápisu. | Lokální fronta se po obnovení připojení úspěšně odeslala a vyprázdnila bez vzniku duplicitního záznamu. | PROVOZ – potvrzeno |
| 6 | Operátor | Zbytek okruhu vyplnit online, dokončit jej a odeslat denní report z technického pohledu. | Denní report obsahuje uložené výsledky i fotografii; odeslání reportu je oddělené od servisní inspekce. | Okruh byl dokončen a odeslán; denní report obsahoval všechny výsledky včetně fotografie. | PROVOZ – potvrzeno |
| 7 | Vedoucí | V *Reportech* zhodnotit všechny výsledky, u závažné závady zvolit *Vlastní servis* a uložit. | Vznikne revize hodnocení a potvrzený servisní případ; původní výsledek operátora zůstává nezměněn. | Report byl zhodnocen, vznikla revize hodnocení a servisní případ; původní záznam operátora zůstal zachován beze změny. | PROVOZ – potvrzeno |
| 8 | Vedoucí / admin | Po běhu notifikačního workeru ověřit e-mailovou zprávu ve schránce oprávněného příjemce. | Oznámení o závažné závadě dorazí oprávněnému vedoucímu nebo administrátorovi. | E-mailové oznámení k potvrzené závažné závadě dorazilo do schránky oprávněného příjemce. | PROVOZ – potvrzeno |
| 9 | Technik | V servisním pohledu odeslat pokus *Opraveno: Ne*, poté v další servisní inspekci *Opraveno: Ano* a otevřít historii. | *Ne* ponechá závadu otevřenou, *Ano* ji uzavře; oba pokusy zůstávají evidovány v historii. | První pokus (*Ne*) ponechal závadu otevřenou, druhý pokus (*Ano*) ji uzavřel; oba záznamy jsou v historii. | PROVOZ – potvrzeno |

**Vyhodnocení:** Úplný ruční E2E průchod od naplánování přes zjištění závady až po její uzavření: **PROVOZ – potvrzeno**.

---

## UAT-02: Izolace účtů a bezpečné předání sdíleného zařízení

**Cíl:** Ověřit oddělení místních dat jednotlivých účtů, upozornění na neodeslanou práci a bezpečné předání zařízení mezi směnami.

**Příprava:** Účty operátorů A a B s vlastními přiřazenými okruhy na sdíleném zařízení.

| # | Role | Postup | Očekávaný výsledek | Doložený výsledek | Stav |
| --- | --- | --- | --- | --- | --- |
| 1 | A | Uložit jeden výsledek offline a znovu otevřít místní frontu. | Koncept náleží identitě A a zůstává připraven k synchronizaci. | Koncept byl uložen pod účtem A a po znovuotevření fronty zůstal dostupný. | PROVOZ – potvrzeno |
| 2 | A | Zahájit odhlášení a zrušit potvrzovací dialog. | Aplikace upozorní na smazání neodeslaných konceptů; po zrušení data zůstanou zachována. | Dialog na neodeslané koncepty upozornil a po jeho zrušení zůstala lokální data zachována. | PROVOZ – potvrzeno |
| 3 | A | Obnovit síť, ručně synchronizovat, ověřit výsledek na serveru a odhlásit se. | Práce se uloží na server a odhlášení vyčistí místní data účtu A. | Výsledek byl synchronizován na server a po odhlášení byla lokální data účtu A odstraněna. | PROVOZ – potvrzeno |
| 4 | B | Přihlásit se účtem B, otevřít vlastní plán a uložit výsledek. | B nevidí místní koncepty účtu A; výsledek B se uloží pod jeho identitou. | Účet B neviděl žádná místní data účtu A a uložil vlastní výsledek pod svou identitou. | PROVOZ – potvrzeno |
| 5 | A | Po odhlášení B se znovu přihlásit účtem A a ověřit dříve synchronizovaný výsledek. | Synchronizovaný výsledek je na serveru; dříve vyčištěné místní koncepty se neobnovují. | Synchronizovaný výsledek byl na serveru k dispozici a místní fronta zůstala čistá. | PROVOZ – potvrzeno |
| 6 | A | Vytvořit testovací koncept offline a potvrdit odhlášení navzdory varování; po novém přihlášení ověřit frontu. | Potvrzené odhlášení koncept smaže a nevznikne serverový výsledek. | Koncept byl při odhlášení smazán, na serveru nevznikl záznam a fronta po návratu byla prázdná. | PROVOZ – potvrzeno |

**Vyhodnocení:** Úplný ruční průchod předáním sdíleného zařízení se skutečnými relacemi Entra ID: **PROVOZ – potvrzeno**.

---

## UAT-03: Oprávnění a oddělení provozů

**Cíl:** Ověřit odmítnutí neoprávněného čtení i zápisu napříč rolemi a provozy a zachování původních výsledků kontrol.

**Příprava:** Dva provozy. Operátor s přístupem pouze k jednomu provozu a s otevřenou závažnou závadou. Účty `TECHNICIAN`, `SUPERVISOR`, `MANAGER` a `ADMIN`.

| # | Role | Postup | Očekávaný výsledek | Doložený výsledek | Stav |
| --- | --- | --- | --- | --- | --- |
| 1 | Operátor | Pokusit se zobrazit cizí provoz v aplikaci i přímým dotazem na jeho data. | Cizí data se nezobrazí; datové rozhraní požadavek odmítne (`403`/`404`). | Přístup k datům cizího provozu byl v rozhraní i na úrovni API odmítnut. | PROVOZ – potvrzeno |
| 2 | Operátor | U závažné závady se pokusit odeslat servisní pokus (*Ano* i *Ne*). | Operátor nemůže uzavřít ani servisně vyřídit závažnou závadu. | Zápis servisního pokusu k závažné závadě byl operátorovi v obou případech odepřen. | PROVOZ – potvrzeno |
| 3 | Technik | Pokusit se upravit definici kontroly nebo vytvořit nové zařízení. | Úprava katalogu vyžaduje `ADMIN` nebo `SUPERVISOR`; technik je odmítnut. | Technik neměl možnost měnit definice kontrol ani zakládat zařízení; přímý pokus byl odmítnut. | PROVOZ – potvrzeno |
| 4 | Vedoucí | Zhodnotit report, ověřit neměnnost původního výsledku a pokusit se otevřít správu uživatelů. | Hodnocení vytvoří revizi bez přepisu původního záznamu; `SUPERVISOR` nemá přístup ke správě uživatelů. | Původní záznam operátora zůstal nezměněn; správa uživatelů byla pro vedoucího nedostupná. | PROVOZ – potvrzeno |
| 5 | Manažer | Ověřit úpravu běžné role ve svém rozsahu a pokusit se přiřadit roli `ADMIN`. | `MANAGER` smí měnit běžné role ve svém rozsahu, ale nemůže přidělit roli `ADMIN`. | Změna běžné role ve vlastním rozsahu proběhla; povýšení na `ADMIN` systém nepovolil. | PROVOZ – potvrzeno |

**Vyhodnocení:** Kompletní ruční ověření oprávnění a izolace provozů pod reálnými účty: **PROVOZ – potvrzeno**.

---

## UAT-04: Přechod provozního dne a odložení kontroly

**Cíl:** Ověřit výpočet provozního dne (`Europe/Prague`), odložení kontroly na další den, pozdní odeslání dokončeného okruhu a uzavření nedokončeného konceptu přes půlnoc.

**Příprava:** Tři přiřazené okruhy v den $D$ (nevyplněná kontrola v prvním, druhý určený k dokončení do `READY`, třetí ponechaný jako `DRAFT`). Průchod přes skutečnou půlnoc v časové zóně provozu.

| # | Role | Postup | Očekávaný výsledek | Doložený výsledek | Stav |
| --- | --- | --- | --- | --- | --- |
| 1 | Vedoucí / admin | V den $D$ u nevyplněné kontroly použít volbu *Provést zítra* (a ověřit, že operátor tuto volbu nemá). | Kontrola se odloží na den $D+1$ a nebrání dokončení denního plánu; operátor volbu nemá. | Kontrola byla odložena na $D+1$ a zmizela z plánu dne $D$; operátorovi nebyla volba přístupná. | PROVOZ – potvrzeno |
| 2 | Operátor | Druhý okruh dokončit do stavu `READY`, třetí uložit částečně jako `DRAFT`; oba před půlnocí neodesílat. | Stavy jsou uloženy na serveru a denní report zatím nevznikl. | Oba okruhy zůstaly uloženy na serveru ve stavech `READY` a `DRAFT` bez odeslání reportu. | PROVOZ – potvrzeno |
| 3 | Operátor | Po půlnoci (den $D+1$) otevřít plán a odeslat včerejší okruh ve stavu `READY`. | Odložená kontrola je v plánu dne $D+1$; odeslaný `READY` okruh zůstává přiřazen dni $D$. | Odložená kontrola se zobrazila v novém dni $D+1$; včerejší `READY` okruh se odeslal pod původním datem dne $D$. | PROVOZ – potvrzeno |
| 4 | Operátor | Pokusit se po půlnoci dopracovat včerejší `DRAFT` okruh a porovnat jej s novým dnem. | Historický `DRAFT` nelze dále vyplňovat ani odeslat; nový den se řídí novým harmonogramem. | Včerejší nedokončený `DRAFT` zůstal po půlnoci uzavřený pro úpravy a neblokoval plán dne $D+1$. | PROVOZ – potvrzeno |

**Vyhodnocení:** Kompletní ruční průchod přechodem provozního dne přes půlnoc na živém nasazení: **PROVOZ – potvrzeno**.

---

## UAT-05: Exporty, SharePoint a odolnost e-mailových oznámení

**Cíl:** Ověřit přenos exportů na SharePoint včetně ochrany proti přepisu při konfliktu a odolnost doručování e-mailových oznámení při dočasném výpadku.

**Příprava:** Účet `MANAGER` nebo `ADMIN`, cílová složka *Servisní listy* na SharePointu, oprávněný příjemce oznámení a oddělený testovací režim pro ověření konfliktu a dočasné chyby přenosu.

**Obsazení role při ověřování exportů:** Přehledy a exporty ověřoval servisní technik, kterému byla pro tento účel dočasně přidělena aplikační role Manažer (`MANAGER`), protože pracovník běžně zastávající tuto roli neměl na testování čas. Oprávnění vyplývalo z přidělené aplikační role, nikoli z pracovní pozice testujícího.

| # | Role | Postup | Očekávaný výsledek | Doložený výsledek | Stav |
| --- | --- | --- | --- | --- | --- |
| 1 | Manažer (`MANAGER`) | Vytvořit XLSX export, odeslat jej na SharePoint a soubor ze složky *Servisní listy* stáhnout a otevřít. | V cílové složce vznikne čitelný XLSX soubor; `SUPERVISOR` nemá oprávnění exportovat. | Export byl odeslán na SharePoint, stažen a bezchybně otevřen; vedoucí provozu export spouštět nemohl. | PROVOZ – potvrzeno |
| 2 | Manažer / admin | Ve vyhrazené složce upravit obsah cílového souboru pod stejným názvem a opakovat přenos téhož exportu. | Přenos odmítne přepsání cizího obsahu, ohlásí konflikt (`SP_REMOTE_CONFLICT`) a původní soubor zachová. | Aplikace detekovala neshodu obsahu, soubor nepřepsala a zaznamenala kolizi `SP_REMOTE_CONFLICT`. | PROVOZ – potvrzeno |
| 3 | Vedoucí / admin | Zhodnotit závažnou závadu, nechat proběhnout notifikační worker a ověřit doručení e-mailu ve schránce příjemce. | Oznámení dorazí aktuálně oprávněnému příjemci podle identity v Microsoft Graph. | E-mailové oznámení bylo odesláno a potvrzeno ve schránce oprávněného příjemce. | PROVOZ – potvrzeno |
| 4 | Admin + příjemce | Vyvolat dočasné odmítnutí v testovacím workeru (stav `FAILED`), poté obnovit spojení před vyčerpáním pokusů a ověřit doručení. | Událost zůstane zachována ve frontě, po obnovení přejde do `ACCEPTED` a zpráva dorazí do schránky. | Při výpadku přešla událost do `FAILED`, po obnovení se automaticky zopakovala (`ACCEPTED`) a e-mail dorazil. | PROVOZ – potvrzeno |

**Vyhodnocení:** Kompletní ruční ověření exportů na SharePoint, ochrany proti přepisu i odolnosti e-mailových oznámení: **PROVOZ – potvrzeno**.

---

## Souhrn akceptace

| Scénář | Název scénáře | Výsledek ověření |
| --- | --- | --- |
| **UAT-01** | Denní kontrola, hodnocení reportu a oprava závady | **PROVOZ – potvrzeno** |
| **UAT-02** | Izolace účtů a bezpečné předání sdíleného zařízení | **PROVOZ – potvrzeno** |
| **UAT-03** | Oprávnění a oddělení provozů | **PROVOZ – potvrzeno** |
| **UAT-04** | Přechod provozního dne a odložení kontroly | **PROVOZ – potvrzeno** |
| **UAT-05** | Exporty, SharePoint a odolnost e-mailových oznámení | **PROVOZ – potvrzeno** |
