import { getMe } from "../shared/api/api-client";
import { useEffect, useState } from "react";
import { authConfigured, initializeAuth, login } from "../shared/api/auth";
import { Dashboard } from "./Dashboard";
import { ErrorMessage } from "../shared/components/ui";
type Me = Parameters<typeof Dashboard>[0]["me"];
export function App() {
  const [me, setMe] = useState<Me>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let alive = true;
    void initializeAuth()
      .then(async (signedIn) => {
        if (signedIn) {
          const user = await getMe();
          if (alive) setMe(user);
        }
      })
      .catch((e) => {
        if (alive)
          setError(e instanceof Error ? e.message : "Přihlášení selhalo.");
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, []);
  if (me) return <Dashboard me={me} />;
  return (
    <>
      <header className="app-header">
        <img
          className="brand-logo"
          src="/engineering.svg"
          alt="EFG Engineering"
        />
      </header>
      <main className="login">
        <h1>Kontroly bioplynových stanic</h1>
        <p>Přihlaste se firemním účtem.</p>
        <ErrorMessage message={error} />
        {busy ? (
          <p role="status">Ověřuji přihlášení…</p>
        ) : authConfigured ? (
          <button
            onClick={() =>
              void login().catch(() => setError("Přihlášení se nezdařilo."))
            }
          >
            Přihlásit přes Microsoft
          </button>
        ) : (
          <p role="status">
            Firemní přihlášení zatím není nakonfigurováno. Obraťte se na správce
            aplikace.
          </p>
        )}
      </main>
    </>
  );
}
