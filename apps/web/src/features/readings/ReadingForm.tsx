import { useRef, useState, type FormEvent } from "react";
import {
  createDeviceReading,
  correctDeviceReading,
  listDeviceReadings,
} from "../../shared/api/api-client";
import { Modal, Field, ErrorMessage } from "../../shared/components/ui";
type Reading = Awaited<
  ReturnType<typeof listDeviceReadings>
>["items"][number]["effective"];
export function ReadingForm({
  deviceId,
  target,
  canCorrect,
  close,
  saved,
}: {
  deviceId: string;
  target?: Reading;
  canCorrect: boolean;
  close: () => void;
  saved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [decrease, setDecrease] = useState(target?.decreaseAllowed ?? false);
  const pending = useRef<{ payload: string; operationId: string } | undefined>(
    undefined,
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const reason = String(f.get("reason") ?? "").trim();
    const valueHours = String(f.get("valueHours")).replace(",", ".");
    const payload = JSON.stringify({
      valueHours,
      allowDecrease: decrease,
      reason: reason || undefined,
    });
    if (pending.current?.payload !== payload)
      pending.current = { payload, operationId: crypto.randomUUID() };
    setBusy(true);
    setError("");
    try {
      const body = {
        operationId: pending.current!.operationId,
        valueHours,
        allowDecrease: decrease,
      };
      if (target) await correctDeviceReading(target.id, { ...body, reason });
      else
        await createDeviceReading(deviceId, {
          ...body,
          ...(reason ? { reason } : {}),
        });
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Zápis se nezdařil.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={target ? "Oprava odečtu" : "Nový ruční odečet"}
      close={() => {
        if (!busy) close();
      }}
    >
      <form onSubmit={(e) => void submit(e)}>
        <fieldset disabled={busy}>
          <ErrorMessage message={error} />
          {target && (
            <p>
              Původní hodnota zůstane v historii. Opravujete účinnou hodnotu{" "}
              {target.valueHours} h.
            </p>
          )}
          <Field label="Motohodiny (h)">
            <input
              aria-label="Motohodiny (h)"
              aria-describedby="reading-precision"
              name="valueHours"
              inputMode="decimal"
              required
              pattern="[0-9]+([.,][0-9])?"
              maxLength={13}
              defaultValue={target?.valueHours}
            />
            <small id="reading-precision">
              Nezáporné číslo, nejvýše jedno desetinné místo. Nula je platná.
            </small>
          </Field>
          {canCorrect && (
            <label className="check">
              <input
                type="checkbox"
                checked={decrease}
                onChange={(e) => setDecrease(e.target.checked)}
              />
              Povolit odůvodněný pokles (výměna/reset měřidla)
            </label>
          )}
          <Field label={target || decrease ? "Důvod" : "Poznámka (volitelná)"}>
            <textarea
              name="reason"
              required={!!target || decrease}
              maxLength={1000}
            />
          </Field>
          <p className="hint">
            Čas nového odečtu určuje server. Nižší hodnota bez oprávněné výjimky
            se odmítne; automatický reset ani servisní práh se nepočítá.
          </p>
          <footer className="form-actions">
            <button type="button" className="secondary" onClick={close}>
              Zrušit
            </button>
            <button type="submit">
              {busy ? "Ukládám…" : target ? "Uložit opravu" : "Uložit odečet"}
            </button>
          </footer>
        </fieldset>
      </form>
    </Modal>
  );
}
