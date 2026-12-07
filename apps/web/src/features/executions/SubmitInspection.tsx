import { useRef, useState } from "react";
import { getDailyPlan, submitInspection } from "../../shared/api/api-client";
import { ErrorMessage } from "../../shared/components/ui";
type Plan = Awaited<ReturnType<typeof getDailyPlan>>;
export function SubmitInspection({
  plan,
  actorId,
  submitted,
}: {
  plan: Plan;
  actorId: string;
  submitted: (id: string) => void;
}) {
  const ready = plan.groups.filter(
    (g) =>
      g.state === "READY" &&
      g.performerId === actorId &&
      g.executionId &&
      g.version,
  );
  const [selected, setSelected] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  const request = useRef<{ fingerprint: string; key: string } | null>(null);
  async function submit() {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const body = {
        businessDate: plan.date,
        executions: ready
          .filter((g) => selected.includes(g.executionId!))
          .map((g) => ({ id: g.executionId!, expectedVersion: g.version! }))
          .sort((a, b) => a.id.localeCompare(b.id)),
      };
      const fingerprint = JSON.stringify(body);
      if (request.current?.fingerprint !== fingerprint)
        request.current = { fingerprint, key: crypto.randomUUID() };
      const result = await submitInspection(
        plan.plantId,
        { "Idempotency-Key": request.current.key },
        body,
      );
      setSuccess(
        `Inspekce ${result.id} byla definitivně odeslána. Najdete ji v Historii kontrol.`,
      );
      setSelected([]);
      submitted(result.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odeslání se nezdařilo.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="submission-box" aria-label="Odeslání inspekce">
      <h3>Odeslat dokončené okruhy</h3>
      <ErrorMessage message={error} />
      {success && (
        <p role="status" className="notice success">
          {success}
        </p>
      )}
      {plan.date < plan.today && ready.length > 0 && (
        <p className="notice">
          Pozdní odeslání: provozní den zůstane {plan.date}; čas odeslání bude
          aktuální.
        </p>
      )}
      {ready.length ? (
        <>
          <p>
            Vyberte jeden nebo více vlastních dokončených okruhů. Po odeslání už
            původní výsledky nelze měnit.
          </p>
          {ready.map((g) => (
            <label className="check" key={g.executionId}>
              <input
                type="checkbox"
                disabled={busy}
                checked={selected.includes(g.executionId!)}
                onChange={(e) =>
                  setSelected((ids) =>
                    e.target.checked
                      ? [...ids, g.executionId!]
                      : ids.filter((id) => id !== g.executionId),
                  )
                }
              />
              {g.name}
            </label>
          ))}
          <div className="form-actions">
            <button
              disabled={
                busy || !ready.some((g) => selected.includes(g.executionId!))
              }
              onClick={() => void submit()}
            >
              {busy ? "Odesílám…" : "Definitivně odeslat inspekci"}
            </button>
          </div>
        </>
      ) : (
        <p>Žádné vlastní dokončené okruhy připravené k odeslání.</p>
      )}
    </section>
  );
}
