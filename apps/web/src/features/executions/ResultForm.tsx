import { useEffect, useState, type FormEvent, type ReactNode } from "react";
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
      const data = await saveExecutionResults(execution.id, {
        expectedVersion: execution.version,
        items: [
          {
            occurrenceId: item.occurrenceId!,
            outcome: outcome as "OK" | "MINOR" | "MAJOR" | "INFO",
            comment: comment.trim() || null,
            numericValue:
              measured && item.definition.valueKind === "NUMBER" ? value : null,
            ...(measured && item.definition.valueKind === "HOURS"
              ? readingId
                ? { readingId }
                : { reading: { operationId, valueHours: value } }
              : {}),
          },
        ],
      });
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
    <form onSubmit={(e) => void submit(e)} className="result-form">
      <ErrorMessage message={error} />
      <fieldset disabled={busy}>
        <legend className="sr-only">Výsledek kontroly</legend>
        <Field
          label={
            outcome === "OK" ? "Poznámka (nepovinná)" : "Komentář (povinný)"
          }
        >
          <textarea
            rows={3}
            maxLength={4000}
            required={!!outcome && outcome !== "OK"}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </Field>
        {!outcome && (
          <p className="hint outcome-hint">
            Výsledek zatím není zvolený. Vyberte stav odpovídající skutečnosti.
          </p>
        )}
        <h3 className="outcome-heading">Výsledek kontroly</h3>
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
          <p className="hint">
            Informace splní povinnost dokumentace. Nezapočítá se jako fyzicky
            provedená kontrola.
          </p>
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
            disabled={!outcome}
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
