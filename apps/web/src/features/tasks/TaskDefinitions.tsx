import { useEffect, useState } from "react";
import { listTaskVersions } from "../../shared/api/api-client";
import { ErrorMessage } from "../../shared/components/ui";
type History = Awaited<ReturnType<typeof listTaskVersions>>;
export function TaskDefinitions({
  taskId,
}: {
  taskId: string;
}) {
  const [history, setHistory] = useState<History>();
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    void listTaskVersions(taskId)
      .then((h) => {
        if (alive) setHistory(h);
      })
      .catch((e) => {
        if (alive)
          setError(e instanceof Error ? e.message : "Chyba připojení.");
      });
    return () => {
      alive = false;
    };
  }, [taskId]);
  return (
    <>
      <ErrorMessage message={error} />
      {history ? (
        <>
          <p>Účinnost je uvedena jako místní datum BPS ({history.timeZone}).</p>
          {history.versions.map((v) => (
            <article className="definition-card" key={v.id}>
              <h3>
                Verze {v.revision}: {v.name}
              </h3>
              <p>
                Od {v.effectiveFromDate} · {v.enabled ? "Zapnutá" : "Vypnutá"} ·{" "}
                {v.required ? "Povinná" : "Nepovinná"}
              </p>
              <p>{v.instructions || "Bez dalších pokynů."}</p>
              <p>
                {v.scheduleKind === "ONCE"
                  ? "Jednorázově"
                  : `Každých ${v.intervalCount} ${v.intervalUnit}`}{" "}
                · Kotva {v.anchorDate} · Hodnota {v.valueKind}
                {v.unit ? ` (${v.unit})` : ""}
              </p>
            </article>
          ))}
        </>
      ) : (
        !error && <p role="status">Načítám verze…</p>
      )}
    </>
  );
}
