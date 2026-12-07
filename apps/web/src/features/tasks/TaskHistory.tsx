import { useEffect, useState } from "react";
import { listTaskResults } from "../../shared/api/api-client";
import { Modal, ErrorMessage } from "../../shared/components/ui";
import { outcomeLabels } from "../../shared/components/OutcomeBadge";
import { Pagination } from "../../shared/components/Pagination";
import { TaskDefinitions } from "./TaskDefinitions";
function TaskResults({ taskId }: { taskId: string }) {
  const [page, setPage] = useState(1);
  const [data, setData] =
    useState<Awaited<ReturnType<typeof listTaskResults>>>();
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    setData(undefined);
    setError("");
    void listTaskResults(taskId, { page })
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((e) => {
        if (alive)
          setError(e instanceof Error ? e.message : "Chyba připojení.");
      });
    return () => {
      alive = false;
    };
  }, [taskId, page]);
  return (
    <>
      <ErrorMessage message={error} />
      {data ? (
        <>
          <div className="table-scroll">
            <table className="task-history-table">
              <thead>
                <tr>
                  <th>Název</th>
                  <th>Stav</th>
                  <th>Hodnota / popis</th>
                  <th>Datum kontroly</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>
                      <span className={`outcome-${r.outcome}`}>
                        <span
                          className="status-square"
                          role="img"
                          aria-label={outcomeLabels[r.outcome]}
                        />
                      </span>
                    </td>
                    <td>
                      {r.value != null
                        ? `${r.value}${r.unit ? ` ${r.unit}` : ""}`
                        : (r.comment ?? "—")}
                      {r.value != null && r.comment && (
                        <small className="history-comment">{r.comment}</small>
                      )}
                    </td>
                    <td>
                      <time dateTime={r.observedAt}>
                        {new Date(r.observedAt).toLocaleDateString("cs-CZ", {
                          timeZone: data.timeZone,
                        })}
                        <br />
                        {new Date(r.observedAt).toLocaleTimeString("cs-CZ", {
                          timeZone: data.timeZone,
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.total && (
            <p className="empty">
              Žádné odeslané výsledky kontroly v povoleném rozsahu.
            </p>
          )}
          {data.total > 25 && (
            <Pagination page={page} total={data.total} onPage={setPage} />
          )}
        </>
      ) : (
        !error && <p role="status">Načítám historii…</p>
      )}
    </>
  );
}
export function InlineTaskHistory({
  taskId,
  defaultOpen = false,
}: {
  taskId: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details
      className="inline-task-history"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        Historie kontrol
        <span className="chevron" aria-hidden="true" />
      </summary>
      {open && <TaskResults taskId={taskId} />}
    </details>
  );
}
export function TaskHistory({
  taskId,
  close,
}: {
  taskId: string;
  close: () => void;
}) {
  const [tab, setTab] = useState<"results" | "definitions">("results");
  return (
    <Modal title="Historie kontroly" close={close} wide>
      <nav className="tabs" aria-label="Historie kontroly">
        <button
          aria-current={tab === "results" ? "page" : undefined}
          onClick={() => setTab("results")}
        >
          Výsledky kontrol
        </button>
        <button
          aria-current={tab === "definitions" ? "page" : undefined}
          onClick={() => setTab("definitions")}
        >
          Verze definice
        </button>
      </nav>
      {tab === "definitions" ? (
        <TaskDefinitions taskId={taskId} />
      ) : (
        <TaskResults taskId={taskId} />
      )}
    </Modal>
  );
}
