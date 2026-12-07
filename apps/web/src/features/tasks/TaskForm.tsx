import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  createTask,
  publishTaskVersion,
  previewTaskDates,
} from "../../shared/api/api-client";
import type { operations } from "../../shared/api/api-types";
import { Modal, Field, ErrorMessage } from "../../shared/components/ui";
type Definition =
  operations["createTask"]["requestBody"]["content"]["application/json"]["definition"];
type Existing = {
  id: string;
  latestVersion: Definition & { revision: number };
};
type Choice = { id: string; name: string; active: boolean };
function shift(day: string, n: number) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function formSnapshot(form: HTMLFormElement) {
  const entries: [string, FormDataEntryValue][] = [];
  new FormData(form).forEach((value, key) => { if (key !== "previewTo") entries.push([key, value]); });
  return JSON.stringify(entries);
}
export function TaskForm({
  plantId,
  today,
  timeZone,
  devices,
  groups,
  task,
  close,
  saved,
}: {
  plantId: string;
  today: string;
  timeZone: string;
  devices: Choice[];
  groups: Choice[];
  task?: Existing;
  close: () => void;
  saved: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const initialForm = useRef<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  useEffect(() => {
    if (form.current) initialForm.current = formSnapshot(form.current);
  }, []);
  const initial = task?.latestVersion;
  const [kind, setKind] = useState<Definition["scheduleKind"]>(
    initial?.scheduleKind ?? "RECURRING",
  );
  const [valueKind, setValueKind] = useState<Definition["valueKind"]>(
    initial?.valueKind ?? "NONE",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [effectiveTouched, setEffectiveTouched] = useState(false);
  const [dates, setDates] = useState<string[]>();
  const earliestEffectiveDate = shift(today, 1);
  const correctingFutureVersion = !!initial && initial.effectiveFromDate > today;
  const effective = correctingFutureVersion
    ? initial.effectiveFromDate
    : earliestEffectiveDate;
  const [effectiveDate, setEffectiveDate] = useState(effective);
  function requestClose() {
    if (busy) return;
    if (form.current && initialForm.current !== formSnapshot(form.current)) {
      setConfirmDiscard(true);
    } else close();
  }
  function definition(): Definition {
    const f = new FormData(form.current!);
    return {
      name: String(f.get("name")),
      instructions: String(f.get("instructions")),
      effectiveFromDate: String(f.get("effectiveFromDate")),
      enabled: f.get("enabled") === "on",
      required: f.get("required") === "on",
      valueKind,
      unit:
        valueKind === "NONE"
          ? null
          : valueKind === "HOURS"
            ? "h"
            : String(f.get("unit")).trim() || null,
      scale:
        valueKind === "NONE"
          ? null
          : valueKind === "HOURS"
            ? 1
            : Number(f.get("scale")),
      scheduleKind: kind,
      intervalUnit:
        kind === "ONCE"
          ? null
          : (f.get("intervalUnit") as Definition["intervalUnit"]),
      intervalCount: kind === "ONCE" ? null : Number(f.get("intervalCount")),
      anchorDate: String(f.get("anchorDate")),
    };
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const d = definition();
      // An automatically suggested publication day is not itself a user edit.
      if (initial && Object.entries(d).every(([key, value]) =>
        key === "effectiveFromDate" && !effectiveTouched ||
        initial[key as keyof typeof initial] === value,
      )) {
        saved();
        return;
      }
      const f = new FormData(form.current!);
      if (task)
        await publishTaskVersion(task.id, {
          ...d,
          expectedLatestRevision: task.latestVersion.revision,
        });
      else
        await createTask({
          plantId,
          taskGroupId: String(f.get("taskGroupId")),
          deviceId: String(f.get("deviceId")),
          definition: d,
        });
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba připojení.");
    } finally {
      setBusy(false);
    }
  }
  async function preview() {
    if (!form.current?.reportValidity()) return;
    setBusy(true);
    setError("");
    setDates(undefined);
    try {
      const d = definition();
      const f = new FormData(form.current);
      const result = await previewTaskDates({
        plantId,
        definition: d,
        fromDate: d.effectiveFromDate,
        toDate: String(f.get("previewTo")),
      });
      setDates(result.dates);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba připojení.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={!task ? "Nový kontrolní úkol" : correctingFutureVersion ? "Upravit budoucí nastavení kontroly" : "Publikovat novou verzi úkolu"}
      close={requestClose}
      closeDisabled={busy}
    >
      <form
        ref={form}
        onSubmit={(e) => void submit(e)}
        onChange={() => setDates(undefined)}
      >
        {confirmDiscard && (
          <section className="notice" role="alertdialog" aria-label="Zahodit změny definice kontroly">
            <p>Zahodit neuložené změny kontroly? Uložená definice zůstane zachována.</p>
            <div className="form-actions">
              <button type="button" className="secondary" onClick={() => setConfirmDiscard(false)}>Pokračovat v úpravě</button>
              <button type="button" onClick={close}>Zahodit změny a zavřít</button>
            </div>
          </section>
        )}
        <fieldset disabled={busy}>
          <ErrorMessage message={error} />
          <p className="hint">
            Časová zóna: {timeZone}. Budoucí nepoužité nastavení lze opravit.
            Změna již účinného nastavení vytvoří novou verzi.
            Účinnost lze nastavit nejdříve od zítřka.
          </p>
          {!task && (
            <>
              <Field label="Kontrolní okruh">
                <select name="taskGroupId" required>
                  <option value="">Vyberte okruh</option>
                  {groups
                    .filter((g) => g.active)
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Zařízení">
                <select name="deviceId" required>
                  <option value="">Vyberte zařízení</option>
                  {devices
                    .filter((d) => d.active)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
              </Field>
            </>
          )}
          <Field label="Název kontroly">
            <input
              name="name"
              required
              maxLength={160}
              defaultValue={initial?.name}
            />
          </Field>
          <Field label="Pokyny">
            <textarea
              name="instructions"
              maxLength={4000}
              defaultValue={initial?.instructions}
            />
          </Field>
          <Field label="Účinné od">
            <input
              name="effectiveFromDate"
              type="date"
              required
              min={earliestEffectiveDate}
              value={effectiveDate}
              onChange={(e) => { setEffectiveTouched(true); setEffectiveDate(e.target.value); }}
            />
          </Field>
          <label className="check">
            <input
              name="enabled"
              type="checkbox"
              defaultChecked={initial?.enabled ?? true}
            />
            Kontrola zapnutá
          </label>
          <label className="check">
            <input
              name="required"
              type="checkbox"
              defaultChecked={initial?.required ?? true}
            />
            Povinné provedení
          </label>
          <Field label="Typ hodnoty">
            <select
              name="valueKind"
              value={valueKind}
              onChange={(e) =>
                setValueKind(e.target.value as Definition["valueKind"])
              }
            >
              <option value="NONE">Bez měření</option>
              <option value="NUMBER">Číselná hodnota</option>
              <option value="HOURS">Motohodiny — ruční odečet</option>
            </select>
          </Field>
          {valueKind === "NUMBER" && (
            <>
              <Field label="Jednotka">
                <input
                  name="unit"
                  maxLength={20}
                  defaultValue={initial?.unit ?? ""}
                />
              </Field>
              <Field label="Desetinná místa">
                <input
                  type="number"
                  name="scale"
                  min={0}
                  max={6}
                  step={1}
                  required
                  defaultValue={
                    initial?.valueKind === "NUMBER" ? (initial.scale ?? 0) : 0
                  }
                />
              </Field>
            </>
          )}
          <Field label="Frekvence">
            <select
              name="scheduleKind"
              value={kind}
              onChange={(e) =>
                setKind(e.target.value as Definition["scheduleKind"])
              }
            >
              <option value="ONCE">Jednorázově</option>
              <option value="RECURRING">Kalendářní opakování</option>
            </select>
          </Field>
          <Field label="Kalendářní kotva">
            <input
              type="date"
              name="anchorDate"
              min={kind === "ONCE" ? effectiveDate : undefined}
              required
              defaultValue={initial?.anchorDate ?? effective}
            />
          </Field>
          {kind === "RECURRING" && (
            <>
              <Field label="Opakovat každých">
                <input
                  type="number"
                  name="intervalCount"
                  min={1}
                  max={2147483647}
                  step={1}
                  required
                  defaultValue={initial?.intervalCount ?? 1}
                />
              </Field>
              <Field label="Jednotka opakování">
                <select
                  name="intervalUnit"
                  defaultValue={initial?.intervalUnit ?? "DAY"}
                >
                  <option value="DAY">Den</option>
                  <option value="WEEK">Týden</option>
                  <option value="MONTH">Měsíc</option>
                  <option value="YEAR">Rok</option>
                </select>
              </Field>
            </>
          )}
          <Field label="Náhled termínů do">
            <input
              type="date"
              name="previewTo"
              required
              defaultValue={shift(effective, 90)}
            />
          </Field>
          <p className="hint">
            Náhled této definice zahrnuje nejvýše 366 dnů od účinnosti.
            Zohledňuje její zapnutí a kalendářní kotvu.
          </p>
          <button
            type="button"
            className="secondary"
            onClick={() => void preview()}
          >
            Zobrazit termíny
          </button>
          {dates && (
            <div role="status">
              <h3>Termíny této definice</h3>
              {dates.length ? (
                <p>{dates.join(", ")}</p>
              ) : (
                <p>V zadaném období nejsou žádné termíny.</p>
              )}
            </div>
          )}
          <footer className="form-actions">
            <button type="button" className="secondary" onClick={requestClose}>
              Zrušit
            </button>
            <button type="submit">
              {busy ? "Ukládám…" : correctingFutureVersion ? "Uložit opravu" : "Publikovat definici"}
            </button>
          </footer>
        </fieldset>
      </form>
    </Modal>
  );
}
