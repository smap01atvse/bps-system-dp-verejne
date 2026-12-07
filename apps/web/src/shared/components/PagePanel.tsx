import type { ReactNode } from "react";
import { ErrorMessage } from "./ui";
export function PagePanel({
  title,
  busy,
  error,
  reload,
  actions,
  filters,
  children,
  retainContentWhileBusy = false,
  catalog = false,
  summary,
}: {
  title: string;
  busy: boolean;
  error: string;
  reload: () => void;
  actions?: ReactNode;
  filters?: ReactNode;
  children: ReactNode;
  retainContentWhileBusy?: boolean;
  catalog?: boolean;
  summary?: ReactNode;
}) {
  return (
    <section className={`panel${catalog ? " catalog-panel" : ""}`} aria-busy={busy}>
      {catalog && filters}
      <div className="toolbar">
        <h2>{title}</h2>
        <div>
          {summary}
          <button className={catalog ? "text-button catalog-refresh" : "secondary"} onClick={reload} aria-label={catalog ? "Obnovit seznam" : undefined} title={catalog ? "Obnovit seznam" : undefined} disabled={busy}>
            {catalog ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 8a8 8 0 1 0 .3 7M20 3v5h-5" /></svg> : "Obnovit"}
          </button>
          {actions}
        </div>
      </div>
      {!catalog && filters}
      <ErrorMessage message={error} />
      {busy && <p role="status">Načítám…</p>}
      {(!busy || retainContentWhileBusy) && !error && children}
    </section>
  );
}
