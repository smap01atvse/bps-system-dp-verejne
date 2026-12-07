import { useEffect, useState, type FormEvent } from "react";
import {
  listAssignments,
  listPerformers,
  replaceAssignmentRange,
} from "../../shared/api/api-client";
import {
  Modal,
  Field,
  ErrorMessage,
  roleLabels,
} from "../../shared/components/ui";
type Schedule = Awaited<ReturnType<typeof listAssignments>>;
type Performer = Awaited<ReturnType<typeof listPerformers>>[number];
function nextDate(today: string) {
  const d = new Date(today + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
export function AssignmentForm({
  groupId,
  groupName,
  active,
  close,
  saved,
}: {
  groupId: string;
  groupName: string;
  active: boolean;
  close: () => void;
  saved: () => void;
}) {
  const [schedule, setSchedule] = useState<Schedule>();
  const [performers, setPerformers] = useState<Performer[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    void Promise.all([listAssignments(groupId), listPerformers(groupId)])
      .then(([s, p]) => {
        if (alive) {
          setSchedule(s);
          setPerformers(p);
        }
      })
      .catch((e) => {
        if (alive)
          setError(e instanceof Error ? e.message : "Chyba připojení.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [groupId, revision]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!schedule) return;
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      await replaceAssignmentRange(groupId, {
        performerId: String(f.get("performerId")),
        fromDate: String(f.get("fromDate")),
        toDate: String(f.get("toDate")) || null,
        reason: String(f.get("reason")),
        expectedGroupVersion: schedule.groupVersion,
      });
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba připojení.");
    } finally {
      setBusy(false);
    }
  }
  const todayAssigned = schedule?.items.some(
    (a) =>
      a.validFromDate.slice(0, 10) <= schedule.today &&
      (!a.validToDate || a.validToDate.slice(0, 10) > schedule.today),
  );
  return (
    <Modal
      title={`Rozpis okruhu: ${groupName}`}
      close={() => {
        if (!busy) close();
      }}
    >
      <ErrorMessage message={error} />
      {loading ? (
        <p role="status">Načítám rozpis…</p>
      ) : schedule ? (
        <>
          <p>
            Časová zóna: {schedule.timeZone}. Dnes: {schedule.today}.
          </p>
          {!todayAssigned && (
            <p className="hint">
              Dnes nepřiřazeno. Provádění kontrol je bez přiřazení zablokováno.
            </p>
          )}
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Od (včetně)</th>
                  <th>Do (bez)</th>
                  <th>Vykonavatel</th>
                </tr>
              </thead>
              <tbody>
                {schedule.items.map((a) => (
                  <tr key={a.id}>
                    <td>{a.validFromDate.slice(0, 10)}</td>
                    <td>{a.validToDate?.slice(0, 10) ?? "Bez konce"}</td>
                    <td>
                      {performers.find((p) => p.id === a.performerId)
                        ?.displayName ?? `Nedostupný účet (${a.performerId})`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!schedule.items.length && <p className="empty">Žádná přiřazení.</p>}
          <form onSubmit={(e) => void submit(e)}>
            <fieldset disabled={busy || !active}>
              <h3>Nahradit vybraný úsek rozpisu</h3>
              <p className="hint">
                Ostatní dny zůstanou zachovány. Dnešek lze změnit jen před
                zahájením výkonu. Minulé dny se nemění.
              </p>
              <Field label="Vykonavatel">
                <select name="performerId" required>
                  <option value="">Vyberte uživatele</option>
                  {performers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName} — {roleLabels[p.roleCode]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Od data (včetně)">
                <input
                  type="date"
                  name="fromDate"
                  min={schedule.today}
                  defaultValue={nextDate(schedule.today)}
                  required
                />
              </Field>
              <Field label="Do data (bez tohoto dne)">
                <input type="date" name="toDate" min={schedule.today} />
                <small>Prázdné znamená bez konce.</small>
              </Field>
              <Field label="Důvod změny">
                <textarea name="reason" required maxLength={1000} />
              </Field>
              <footer className="form-actions">
                <button type="button" className="secondary" onClick={close}>
                  Zavřít
                </button>
                <button type="submit">
                  {busy ? "Ukládám…" : "Uložit rozpis"}
                </button>
              </footer>
            </fieldset>
          </form>
          {!active && <p className="hint">Neaktivní okruh nelze přiřazovat.</p>}
          <button
            className="secondary"
            disabled={busy}
            onClick={() => setRevision((v) => v + 1)}
          >
            Obnovit rozpis
          </button>
        </>
      ) : (
        <button onClick={() => setRevision((v) => v + 1)}>Zkusit znovu</button>
      )}
    </Modal>
  );
}
