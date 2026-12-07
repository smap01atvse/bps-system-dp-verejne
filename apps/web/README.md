# Hranice React frontendu

- `src/app`: inicializace aplikace, layout/navigace a výběr BPS. Layout předává vybranou BPS jednotlivým stránkám; nevlastní jejich formuláře ani datové seznamy.
- `src/features/users`, `plants`, `locations`, `devices`, `task-groups`, `tasks`, `executions`, `readings`, `inspections`, `audit`: stránky vlastní načítání a stav konkrétní agendy, formuláře vlastní validaci vstupu a mutaci. Doménová oprávnění v UI slouží pro dostupnost akcí; autoritu má server.
- `src/shared/components`: skutečně sdílené vizuální prvky (dialog, pole, chyba, ikona, panel). Bez doménových mutací.
- `src/shared/api`: MSAL, autentizovaný transport, generovaný klient a OpenAPI typy; `models.ts` pouze odvozuje používané typy z kontraktu. Regenerace: `npm run api:generate` v kořeni.

Další funkce dostávají vlastní feature až při implementaci. Funkční oblast může mít více pohledů (operátor, správa, historie), ale zachovává společné doménové hranice. Soubory nesmí záviset na implementaci jiné feature: společná vazba se předává jako ID nebo typovaný kontrakt. QR, přílohy či synchronizace se při implementaci připojí k příslušné doménové akci; vizuální komponenty je nepřebírají. V I1 se neudržuje druhá lokální databáze ani obecná vrstva repositories.

Vzhled sdílí `style.css`; SVG použité jako dekorace mají prázdný alt a akce zachovávají textový přístupný název. Použité ikony z dodaného assets.zip jsou v public/icons; archivní metadata macOS se nepřebírají.

`tests/browser-visual` je samostatná syntetická testovací konfigurace mimo produkční entry; nesmí se použít jako přihlášení ani označit za SQL/Entra E2E.
