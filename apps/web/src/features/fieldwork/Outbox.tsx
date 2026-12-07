import { useEffect, useState } from "react";
import { accountKey } from "../../shared/api/auth";
import { removeLocal } from "./local-store";
import { pendingDrafts, syncDraft, type Pending } from "./outbox";
export function Outbox() {
  const [rows, setRows] = useState<
      { key: string; value: Pending; expired: boolean }[]
    >([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [offline, setOffline] = useState(!navigator.onLine),
    [cached, setCached] = useState(false);
  useEffect(() => {
    const stale = () => setCached(true);
    window.addEventListener("bps-offline-read", stale);
    let live = true;
    const refresh = () => {
      setOffline(!navigator.onLine);
      void pendingDrafts()
        .then((r) => {
          if (live) setRows(r);
        })
        .catch(() => {
          if (live)
            setError(
              "Místní úložiště není dostupné; offline ukládání nelze použít.",
            );
        });
    };
    refresh();
    for (const e of ["bps-local-change", "online", "offline"])
      window.addEventListener(e, refresh);
    return () => {
      window.removeEventListener("bps-offline-read", stale);
      live = false;
      for (const e of ["bps-local-change", "online", "offline"])
        window.removeEventListener(e, refresh);
    };
  }, []);
  async function sync(key: string, value: Pending) {
    setBusy(true);
    setError("");
    try {
      await syncDraft(key, value);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Synchronizace selhala.");
    } finally {
      setBusy(false);
    }
  }
  if (!rows.length && !offline && !cached && !error) return null;
  return (
    <section className="notice" aria-label="Místní fronta">
      <h2>Místní fronta {rows.length > 0 && `(${rows.length})`}</h2>
      {(offline || cached) && (
        <p>
          Zobrazeny místní údaje při nedostupném spojení. Dostupné jsou dříve
          načtené údaje; oprávnění i čas ověří server při synchronizaci.
        </p>
      )}
      <p>
        Koncept v zařízení není odeslanou kontrolou. Před odhlášením jej
        synchronizujte; odhlášení místní data smaže. Neukládejte na sdíleném
        zařízení.
      </p>
      {error && <p role="alert">{error}</p>}
      {rows.map((r) => (
        <article key={r.key}>
          <strong>{r.value.title}</strong>
          <p>
            {r.value.body.items
              .map((i) => `${i.outcome ?? "Vymazání"}: ${i.comment ?? ""}${i.reading?.valueHours != null ? ` · ${i.reading.valueHours} h` : i.numericValue != null ? ` · Hodnota: ${i.numericValue}` : ""}`)
              .join("; ")}
          </p>
          <p>
            {r.expired
              ? "Koncept je starší než 24 hodin. Prohlédněte jej a zadejte výsledek znovu online."
              : r.value.error}
          </p>
          <button
            disabled={busy || r.expired}
            onClick={() => void sync(r.key, r.value)}
          >
            Synchronizovat
          </button>{" "}
          <button
            className="secondary"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  "Zahodit místní koncept? Serverový stav se nezmění.",
                )
              )
                void removeLocal(accountKey(), r.key);
            }}
          >
            Zahodit místní koncept
          </button>
        </article>
      ))}
    </section>
  );
}
