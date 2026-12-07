import { useState, type FormEvent } from "react";
import { Modal, Field, ErrorMessage } from "../../shared/components/ui";
import type { Plant } from "../../shared/api/models";
import { createPlant, updatePlant } from "../../shared/api/api-client";
export function PlantForm({
  item,
  close,
  saved,
}: {
  item?: Plant;
  close: () => void;
  saved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      const fields = {
        code: String(f.get("code")),
        name: String(f.get("name")),
        timeZone: String(f.get("timeZone")),
      };
      if (item)
        await updatePlant(item.id, {
          ...fields,
          active: f.get("active") === "on",
          expectedVersion: item.version,
        });
      else await createPlant(fields);
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba připojení.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={`${item ? "Úprava" : "Vytvoření"} BPS`}
      close={() => {
        if (!busy) close();
      }}
    >
      <form onSubmit={(e) => void submit(e)}>
        <fieldset disabled={busy}>
          <ErrorMessage message={error} />{" "}
          <Field label="Kód">
            <input
              name="code"
              defaultValue={item?.code}
              required
              maxLength={32}
              pattern={"[A-Za-z0-9_\\-]+"}
            />
          </Field>
          <Field label="Název">
            <input
              name="name"
              defaultValue={item?.name}
              required
              maxLength={160}
            />
          </Field>
          <Field label="Časová zóna">
            <input
              name="timeZone"
              defaultValue={item?.timeZone ?? "Europe/Prague"}
              required
            />
          </Field>
          {item && (
            <label className="check">
              <input
                type="checkbox"
                name="active"
                defaultChecked={item.active}
              />
              Aktivní
            </label>
          )}
          <footer className="form-actions">
            <button type="button" className="secondary" onClick={close}>
              Zrušit
            </button>
            <button type="submit">{busy ? "Ukládám…" : "Uložit"}</button>
          </footer>
        </fieldset>
      </form>
    </Modal>
  );
}
