import { hasPending } from "../fieldwork/outbox";
import { useEffect, useRef, useState } from "react";
import { completeExecution, getExecution, getDailyPlan, submitInspection } from "../../shared/api/api-client";
import { ErrorMessage } from "../../shared/components/ui";
type Plan = Awaited<ReturnType<typeof getDailyPlan>>;
export function SubmitInspection({
  plan,
  actorId,
  submitted,
  onBusyChange,
}: {
  plan: Plan;
  actorId: string;
  submitted: (id: string, executionIds: string[]) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const candidates = plan.groups.filter(
    (g) =>
      (g.state === "READY" || (g.state === "DRAFT" && plan.date === plan.today &&
        g.summary.remainingRequired === 0 && g.summary.documented > 0)) &&
      g.performerId === actorId &&
      g.executionId &&
      g.version,
  );
  const [selected, setSelected] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  const inFlight = useRef(false);
  const request = useRef<{ selection: string; key: string; body: {
    businessDate: string; executions: {id: string; expectedVersion: number}[];
  } } | null>(null);
  const chosen = candidates.filter(g => selected.includes(g.executionId!));
  const needsCompletion = chosen.some(g => g.state === "DRAFT");
  useEffect(() => {
    onBusyChange?.(busy);
    return () => onBusyChange?.(false);
  }, [busy, onBusyChange]);
  async function submit() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      if (await hasPending()) throw new Error("Nejprve vyřešte místní frontu. Kontrola se dosud neuložila na server.");
      if (!chosen.length) return;
      const selection = JSON.stringify([plan.plantId, plan.date, chosen.map(g => g.executionId).sort()]);
      if (request.current?.selection !== selection) {
        const executions = [];
        for (const group of chosen) {
          let version = group.version!;
          if (group.state === "DRAFT") {
            // A prior attempt can have completed this group before another failed.
            let execution = await getExecution(group.executionId!);
            if (execution.performerId !== actorId || execution.businessDate !== plan.date)
              throw new Error("Okruh už nelze odeslat. Obnovte denní plán.");
            if (execution.state === "DRAFT") {
              if (!execution.canEdit || execution.dayClosed || execution.summary.remainingRequired > 0 || !execution.summary.documented)
                throw new Error("Nejprve vyplňte povinné kontroly a vyřešte místní frontu.");
              execution = await completeExecution(execution.id, {expectedVersion: execution.version});
            }
            if (execution.state !== "READY") throw new Error("Okruh už nelze odeslat. Obnovte denní plán.");
            version = execution.version;
          }
          executions.push({id: group.executionId!, expectedVersion: version});
        }
        const body = {businessDate: plan.date, executions: executions.sort((a,b)=>a.id.localeCompare(b.id))};
        request.current = {selection, body, key: crypto.randomUUID()};
      }
      const result = await submitInspection(
        plan.plantId,
        { "Idempotency-Key": request.current.key },
        request.current.body,
      );
      setSuccess(
        "Inspekce byla definitivně odeslána. Najdete ji v Historii kontrol.",
      );
      setSelected([]);
      submitted(result.id, request.current.body.executions.map(e=>e.id));
      request.current = null;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odeslání se nezdařilo.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="submission-box" aria-label="Odeslání inspekce">
      <h3>Odeslat vyplněné okruhy</h3>
      <ErrorMessage message={error} />
      {error && <button className="secondary" disabled={busy} onClick={()=>{request.current=null;setSelected([]);setError("");}}>Zvolit okruhy znovu</button>}
      {success && (
        <p role="status" className="notice success">
          {success}
        </p>
      )}
      {plan.date < plan.today && candidates.length > 0 && (
        <p className="notice">
          Pozdní odeslání: provozní den zůstane {plan.date}; čas odeslání bude
          aktuální.
        </p>
      )}
      {candidates.length ? (
        <>
          <p>
            Vyberte okruhy k odeslání. Vyplněné okruhy se dokončí automaticky.
            Po odeslání už výsledky nelze měnit.
          </p>
          {candidates.map((g) => (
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
                busy || !candidates.some((g) => selected.includes(g.executionId!))
              }
              onClick={() => void submit()}
            >
              {busy ? "Odesílám…" : needsCompletion ? "Dokončit a odeslat inspekci" : "Definitivně odeslat inspekci"}
            </button>
          </div>
        </>
      ) : (
        <p>Žádné vlastní dokončené okruhy připravené k odeslání.</p>
      )}
    </section>
  );
}
