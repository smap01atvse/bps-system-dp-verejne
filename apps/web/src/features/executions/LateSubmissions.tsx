import { useEffect, useState } from "react";
import { getDailyPlan } from "../../shared/api/api-client";
import { ErrorMessage, Field, Modal } from "../../shared/components/ui";
import { SubmitInspection } from "./SubmitInspection";
type Plan = Awaited<ReturnType<typeof getDailyPlan>>;

export function LateSubmissions({ plantId, actorId, today, submitted, onBusyChange }: {
  plantId: string;
  actorId: string;
  today: string;
  submitted: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const previous = new Date(`${today}T00:00:00Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  const yesterday = previous.toISOString().slice(0, 10);
  const [date, setDate] = useState(yesterday);
  const [plan, setPlan] = useState<Plan>();
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  useEffect(() => {
    onBusyChange?.(sending);
    return () => onBusyChange?.(false);
  }, [sending, onBusyChange]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let alive = true;
    setPlan(undefined);
    setError("");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date >= today) {
      setBusy(false);
      return;
    }
    setBusy(true);
    void getDailyPlan(plantId, { date })
      .then((data) => {
        if (alive) setPlan(data);
      })
      .catch((e) => {
        if (alive) setError(e instanceof Error ? e.message : "Načtení se nezdařilo.");
      })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [plantId, date, today, refresh]);
  return (
    <section aria-label="Pozdní odeslání dokončených okruhů">
      <p>Vyberte den, ve kterém jste okruhy dokončili. Lze je pouze odeslat; výsledky minulého dne už nelze doplňovat. Dnešní kontroly vyplňujte samostatně v denním plánu.</p>
      <Field label="Den dokončených okruhů">
        <input type="date" required max={yesterday} value={date} disabled={sending} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <ErrorMessage message={error} />
      {success && <p role="status" className="notice success">{success}</p>}
      {error && <button className="secondary" onClick={() => setRefresh((v) => v + 1)}>Zkusit načíst znovu</button>}
      {busy && <p role="status">Načítám dokončené okruhy…</p>}
      {plan && <SubmitInspection key={`${plantId}:${date}`} plan={plan} actorId={actorId} onBusyChange={setSending} submitted={(id) => {
        setSuccess(`Inspekce ${id} byla odeslána za den ${plan.date}.`);
        setRefresh((v) => v + 1);
        submitted();
      }} />}
    </section>
  );
}

export function LateSubmissionsDialog(props: Parameters<typeof LateSubmissions>[0] & { close: () => void }) {
  const [sending, setSending] = useState(false);
  return <Modal title="Dříve dokončené okruhy" close={props.close} closeDisabled={sending}><LateSubmissions {...props} onBusyChange={setSending} /></Modal>;
}
