import { Pagination } from "../../shared/components/Pagination";
import { useEffect, useState } from "react";
import { listAudit } from "../../shared/api/api-client";
import { PagePanel } from "../../shared/components/PagePanel";
export function AuditPage({
  plantId,
  admin,
}: {
  plantId: string;
  admin: boolean;
}) {
  const [all, setAll] = useState(false),
    [page, setPage] = useState(1),
    [data, setData] = useState<Awaited<ReturnType<typeof listAudit>>>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let alive = true;
    setData(undefined);
    setError("");
    if (!plantId && !all) return;
    setBusy(true);
    void listAudit({ plantId: all ? undefined : plantId, page })
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((e) => {
        if (alive)
          setError(e instanceof Error ? e.message : "Načtení se nezdařilo.");
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [plantId, all, page, refresh]);
  return (
    <PagePanel
      title="Audit změn"
      busy={busy}
      error={error}
      reload={() => setRefresh((v) => v + 1)}
      filters={
        admin ? (
          <label className="check">
            <input
              type="checkbox"
              checked={all}
              onChange={(e) => {
                setAll(e.target.checked);
                setPage(1);
              }}
            />
            Celá aplikace včetně globální správy účtů
          </label>
        ) : undefined
      }
    >
      {data ? (
        <>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Čas UTC</th>
                  <th>Událost</th>
                  <th>Aktér</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((i) => (
                  <tr key={i.id}>
                    <td>{i.occurredAt}</td>
                    <td>{i.action}</td>
                    <td className="audit-id">{i.actor}</td>
                    <td>
                      <details>
                        <summary>Zobrazit změnu</summary>
                        <p className="audit-id">{i.entityId}</p>
                        <p className="audit-id">
                          Request ID: {i.requestId ?? "CLI / bez HTTP kontextu"}
                        </p>
                        <h4>Před změnou</h4>
                        <pre className="audit-json">{i.beforeJson ?? "—"}</pre>
                        <h4>Po změně</h4>
                        <pre className="audit-json">{i.afterJson ?? "—"}</pre>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.items.length && (
            <p className="empty">Žádné události v povoleném rozsahu.</p>
          )}
          <Pagination page={page} total={data.total} busy={busy} onPage={setPage} />
        </>
      ) : (
        <p>Vyberte BPS.</p>
      )}
    </PagePanel>
  );
}
