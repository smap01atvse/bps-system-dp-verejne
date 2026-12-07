# Microsoft Entra ID

## Registrace aplikací

1. Založit dvě single-tenant registrace: SPA a API. API nastaví v2 access tokeny (`requestedAccessTokenVersion: 2`) a delegovaný scope `access_as_user`.
2. SPA získá delegované oprávnění k vlastnímu API. Registrovat redirect URI typu SPA `http://localhost:5173/redirect.html` a přesnou produkční HTTPS adresu `/redirect.html`. SPA nemá client secret.
3. Vlastní hodnoty uložit do `.env` nebo serverového prostředí:

| Proměnná | Význam |
|---|---|
| `ENTRA_TENANT_ID` | Organizační tenant |
| `ENTRA_API_CLIENT_ID` | Client ID API (audience) |
| `ENTRA_SPA_CLIENT_ID` | Client ID schválené SPA |
| `ENTRA_SCOPE` | Název scope, např. `access_as_user` |
| `VITE_ENTRA_TENANT_ID` | Tenant pro web |
| `VITE_ENTRA_SPA_CLIENT_ID` | SPA client ID pro web |
| `VITE_ENTRA_API_SCOPE` | Celý scope `api://<API-client-ID>/access_as_user` |

VITE proměnné jsou veřejnou součástí webového buildu. Po změně registrace web znovu sestavit. Žádné tajné hodnoty nedávat do těchto proměnných. Po aplikaci migrací založit prvního správce jednorázovým bootstrapem podle [VYVOJ.md](VYVOJ.md).

## E-mail v reportu

Registrace API může přidat volitelný claim `email` pro access token. Pouhé přidání do ID tokenu SPA nestačí. Server využívá pouze již ověřený token. Chybějící claim nebrání přihlášení, starší reporty se zpětně nedoplňují. Adresa pro oznámení se zjišťuje samostatně přes Graph.

## Kontrola konfigurace

Na cílovém HTTPS prostředí vyzkoušet přihlášení, `/api/me`, obnovu tokenu, odhlášení a odmítnutí tokenu pro jiné API, neznámého nebo deaktivovaného účtu a nepovolené BPS. Ověřit Conditional Access, CSP a redirect bridge (bez COOP hlavičky). Automatické testy se syntetickými tokeny tyto zkoušky nenahrazují.

Reference: [ověřování claims](https://learn.microsoft.com/en-us/entra/identity-platform/claims-validation), [redirect bridge](https://learn.microsoft.com/en-us/entra/msal/javascript/browser/redirect-bridge), [optional claims](https://learn.microsoft.com/en-us/entra/identity-platform/optional-claims-reference).
