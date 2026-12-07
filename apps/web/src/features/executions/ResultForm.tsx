import { ControlPhotos, type PhotoControl } from "../fieldwork/ControlPhotos";
import { accountKey } from "../../shared/api/auth";
import { getLocal, putLocal, removeLocal } from "../fieldwork/local-store";
import { saveDraft, hasPending, pendingDrafts } from "../fieldwork/outbox";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  getExecution,
  listDeviceReadings,
  saveExecutionResults,
} from "../../shared/api/api-client";
import { ErrorMessage, Field } from "../../shared/components/ui";
import { outcomeLabels } from "../../shared/components/OutcomeBadge";
type Execution = Awaited<ReturnType<typeof getExecution>>;
type Item = Execution["items"][number];
export function ResultForm({
  execution,
  item,
  saved,
  onBusyChange,
  history,
}: {
  execution: Execution;
  item: Item;
  saved: (data: Execution) => void;
  onBusyChange?: (busy: boolean) => void;
  history?: ReactNode;
}) {
  const photos = useRef<PhotoControl>(null);
  const [outcome, setOutcome] = useState(item.result?.outcome ?? "");
  const [comment, setComment] = useState(item.result?.comment ?? "");
  const [value, setValue] = useState(
    item.result?.reading?.valueHours ??
      item.result?.retainedReading?.valueHours ??
      item.result?.numericValue ??
      "",
  );
  const [readingId, setReadingId] = useState(
    item.result?.readingId ?? item.result?.retainedReading?.id ?? undefined,
  );
  const [operationId, setOperationId] = useState(() => crypto.randomUUID());
  const [restored, setRestored] = useState(false),
    [draftNotice, setDraftNotice] = useState("");
  const localKey = `form:${execution.id}:${item.occurrenceId}:${execution.version}`;
  useEffect(() => {
    let alive = true;
    const account = accountKey();
    if (!account) {
      setRestored(true);
      return;
    }
    void getLocal<{
      baseVersion: number;
      outcome: string;
      comment: string;
      value: string;
    }>(account, localKey)
      .then((d) => {
        if (!alive) return;
        if (d && d.baseVersion === execution.version) {
          setOutcome(d.outcome);
          setComment(d.comment);
          setValue(d.value);
          setDraftNotice(
            "Obnoven rozepsaný formulář z tohoto zařízení. Dosud není potvrzen serverem.",
          );
        } else if (d)
          setDraftNotice(
            "Serverová verze se změnila. Starší rozepsaný formulář nebyl použit; neodeslanou operaci najdete v místní frontě.",
          );
        setRestored(true);
      })
      .catch(() => {
        if (alive) {
          setRestored(true);
          setDraftNotice(
            "Místní úložiště není dostupné; formulář se při zavření neobnoví.",
          );
        }
      });
    return () => {
      alive = false;
    };
  }, [localKey, execution.version]);
  useEffect(() => {
    if (!restored || !accountKey()) return;
    const timer = window.setTimeout(() => {
      void putLocal(accountKey(), localKey, {
        baseVersion: execution.version,
        outcome,
        comment,
        value,
      }).catch(() =>
        setDraftNotice("Rozepsaný formulář se nepodařilo uchovat místně."),
      );
    }, 300);
    return () => window.clearTimeout(timer);
  }, [outcome, comment, value, restored, localKey, execution.version]);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    onBusyChange?.(busy);
    return () => onBusyChange?.(false);
  }, [busy, onBusyChange]);
  const measured =
    !!outcome && outcome !== "INFO" && item.definition.valueKind !== "NONE";
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!outcome) {
      setError("Nejprve vědomě zvolte výsledek kontroly.");
      return;
    }
    if (outcome !== "OK" && !comment.trim()) {
      setError("K tomuto výsledku doplňte neprázdný komentář.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (
        (await pendingDrafts()).some(
          (row) => row.value.executionId === execution.id,
        )
      )
        throw new Error(
          "Okruh má neodeslaný koncept. Nejprve jej synchronizujte nebo zahoďte v místní frontě.",
        );
      await photos.current?.upload();
      const data = await saveDraft(
        execution.id,
        {
          expectedVersion: execution.version,
          items: [
            {
              occurrenceId: item.occurrenceId!,
              outcome: outcome as "OK" | "MINOR" | "MAJOR" | "INFO",
              comment: comment.trim() || null,
              numericValue:
                measured && item.definition.valueKind === "NUMBER"
                  ? value
                  : null,
              ...(measured && item.definition.valueKind === "HOURS"
                ? readingId
                  ? { readingId }
                  : { reading: { operationId, valueHours: value } }
                : {}),
            },
          ],
        },
        item.definition.name,
      );
      if (accountKey()) await removeLocal(accountKey(), localKey);
      saved(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Uložení se nezdařilo.");
    } finally {
      setBusy(false);
    }
  }
  async function correction() {
    setBusy(true);
    setError("");
    try {
      let page = 1;
      let found = false;
      while (!found) {
        const data = await listDeviceReadings(item.deviceId, { page });
        const chain = data.items.find(
          (x) =>
            x.original.id === readingId ||
            x.corrections.some((c) => c.id === readingId),
        );
        if (chain) {
          setReadingId(chain.effective.id);
          setValue(chain.effective.valueHours);
          found = true;
        } else if (page * 25 >= data.total) {
          throw new Error("Odečet není dostupný.");
        } else page++;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Opravu nelze načíst.");
    } finally {
      setBusy(false);
    }
  }
  async function clear() {
    if (await hasPending()) {
      setError("Nejprve vyřešte místní frontu.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      saved(
        await saveExecutionResults(execution.id, {
          expectedVersion: execution.version,
          items: [
            {
              occurrenceId: item.occurrenceId!,
              outcome: null,
              comment: null,
              numericValue: null,
            },
          ],
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Vymazání se nezdařilo.");
    } finally {
      setBusy(false);
    }
  }
  const [confirmClear, setConfirmClear] = useState(false);
  return (
    <form
      onSubmit={(e) => void submit(e)}
      className={`result-form ${execution.qrRequired ? "media-form" : ""}`}
      data-outcome={outcome}
    >
      {draftNotice && (
        <p role="status" className="notice">
          {draftNotice}
        </p>
      )}
      <ErrorMessage message={error} />
      <fieldset disabled={busy}>
        <legend className="sr-only">Výsledek kontroly</legend>
        <Field
          label={
            execution.qrRequired
              ? "Hodnota / Popis:"
              : outcome === "OK"
                ? "Poznámka (nepovinná)"
                : "Komentář (povinný)"
          }
        >
          <textarea
            aria-label={
              outcome === "OK" ? "Poznámka (nepovinná)" : "Komentář (povinný)"
            }
            placeholder={
              execution.qrRequired && outcome !== "OK"
                ? "Povinný popis (např. stroj demontován)"
                : undefined
            }
            rows={execution.qrRequired ? 2 : 3}
            maxLength={4000}
            required={!!outcome && outcome !== "OK"}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </Field>
        {execution.qrRequired && outcome && outcome !== "OK" && (
          <p className="required-value-hint">
            {outcome === "INFO"
              ? "*Při stavu „INFORMACE“ je nutné vyplnit textovou hodnotu."
              : "*Popište zjištěnou závadu."}
          </p>
        )}
        {!outcome && (
          <p className="hint outcome-hint">
            Výsledek zatím není zvolený. Vyberte stav odpovídající skutečnosti.
          </p>
        )}
        <h3 className="outcome-heading">
          {execution.qrRequired ? "Typ závady" : "Výsledek kontroly"}
        </h3>
        <div className="outcome-options">
          {Object.entries(outcomeLabels).map(([code, label]) => (
            <label key={code} className={`outcome-choice outcome-${code}`}>
              <input
                type="radio"
                required
                name={`outcome-${item.occurrenceId}`}
                value={code}
                checked={outcome === code}
                onChange={() => setOutcome(code)}
              />
              {label}
            </label>
          ))}
        </div>
        {outcome === "INFO" && (
          <details className="hint info-explanation">
            <summary>Co znamená INFO?</summary>
            <p>Informace splní povinnost dokumentace. Nezapočítá se jako fyzicky provedená kontrola.</p>
          </details>
        )}
        {measured && (
          <Field
            label={
              item.definition.valueKind === "HOURS"
                ? "Stav motohodin (h)"
                : `Naměřená hodnota (${item.definition.unit ?? "bez jednotky"})`
            }
          >
            <input
              inputMode="decimal"
              required
              value={value}
              readOnly={!!readingId}
              onChange={(e) => {
                setValue(e.target.value.replace(",", "."));
                setOperationId(crypto.randomUUID());
              }}
            />
          </Field>
        )}
        {measured && readingId && (
          <>
            <p className="hint">
              Autoritativní odečet zůstává uložený. Opravu s důvodem provádí
              vedoucí provozu nebo administrátor v Odečtech motohodin.
            </p>
            <button
              type="button"
              className="secondary"
              onClick={() => void correction()}
            >
              Načíst poslední opravu odečtu
            </button>
          </>
        )}

        {execution.qrRequired && item.occurrenceId && (
          <ControlPhotos
            controlRef={photos}
            deviceId={item.deviceId}
            occurrenceId={item.occurrenceId}
            disabled={busy}
          />
        )}
        {history}
        <div className="form-actions">
          {item.result?.outcome && (
            <button
              type="button"
              className="secondary danger"
              onClick={() => setConfirmClear(true)}
            >
              Vymazat uložený koncept
            </button>
          )}
          <button
            type="submit"
            aria-label="Uložit koncept výsledku"
            disabled={!outcome || !restored}
          >
            {busy ? "Ukládám…" : "Uložit"}
          </button>
        </div>
        {confirmClear && (
          <div className="notice" role="group" aria-label="Potvrzení vymazání">
            <p>
              Vymazat výsledek tohoto úkolu? Povinná položka bude znovu
              nevyplněná. Existující odečet zůstane v historii i uchovaný pro
              tento koncept; audit se nemaže.
            </p>
            <button
              type="button"
              className="secondary"
              onClick={() => setConfirmClear(false)}
            >
              Ponechat výsledek
            </button>{" "}
            <button type="button" onClick={() => void clear()}>
              Potvrdit vymazání výsledku
            </button>
          </div>
        )}
      </fieldset>
    </form>
  );
}
