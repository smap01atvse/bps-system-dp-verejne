import { useState, type FormEvent } from "react";
import {
  createDevice,
  updateDevice,
  listDevices,
} from "../../shared/api/api-client";
import { Modal, Field, ErrorMessage } from "../../shared/components/ui";
import type { Location } from "../../shared/api/models";
type Device = Awaited<ReturnType<typeof listDevices>>[number];
export function DeviceForm({
  item,
  locations,
  plantId,
  close,
  saved,
}: {
  item?: Device;
  locations: Location[];
  plantId: string;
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
        locationId: String(f.get("locationId")) || null,
      };
      if (item)
        await updateDevice(item.id, {
          ...fields,
          active: f.get("active") === "on",
          expectedVersion: item.version,
        });
      else await createDevice({ ...fields, plantId });
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba připojení.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={item ? "Úprava zařízení" : "Nové zařízení"}
      close={() => {
        if (!busy) close();
      }}
    >
      <form onSubmit={(e) => void submit(e)}>
        <fieldset disabled={busy}>
          <ErrorMessage message={error} />
          <Field label="Kód">
            <input
              name="code"
              required
              maxLength={32}
              pattern="[A-Za-z0-9_-]+"
              defaultValue={item?.code}
            />
          </Field>
          <Field label="Název">
            <input
              name="name"
              required
              maxLength={160}
              defaultValue={item?.name}
            />
          </Field>
          <Field label="Lokalita">
            <select name="locationId" defaultValue={item?.locationId ?? ""}>
              <option value="">Bez lokality</option>
              {locations
                .filter((l) => l.active || l.id === item?.locationId)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                    {l.active ? "" : " (neaktivní)"}
                  </option>
                ))}
            </select>
          </Field>
          {item && (
            <>
              <p className="hint">QR kód: {item.qrCode ?? "—"}</p>
              <label className="check">
                <input
                  name="active"
                  type="checkbox"
                  defaultChecked={item.active}
                />
                Aktivní
              </label>
            </>
          )}
          <footer className="form-actions">
            <button className="secondary" type="button" onClick={close}>
              Zrušit
            </button>
            <button type="submit">{busy ? "Ukládám…" : "Uložit"}</button>
          </footer>
        </fieldset>
      </form>
    </Modal>
  );
}
