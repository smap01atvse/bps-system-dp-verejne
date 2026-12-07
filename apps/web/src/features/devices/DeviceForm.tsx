import { useRef, useState, type FormEvent } from "react";
import {
  createDevice,
  updateDevice,
  listDevices,
  addDeviceDocument,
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
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [qrCode, setQrCode] = useState(item?.qrCode ?? "");
  const [qrReason, setQrReason] = useState("");
  const [written, setWritten] = useState<{
    id: string;
    version: number;
    fingerprint: string;
    qrCode?: Device["qrCode"];
  }>();
  const operation = useRef<{ url: string; id: string } | undefined>(undefined);
  const qrChanged = !!(written ?? item) && qrCode.trim() !== ((written ?? item)?.qrCode ?? "");
  function closeForm() {
    if (busy) return;
    if (written) saved();
    else close();
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    let savingDocument = false;
    try {
      if ((written ?? item) && !qrCode.trim()) throw new Error("Vyplňte QR kód zařízení.");
      if (qrChanged && !qrReason.trim()) throw new Error("Vyplňte důvod změny QR kódu.");
      const url = String(form.get("documentUrl") ?? "").trim();
      if (url) {
        let valid = false;
        try {
          const parsed = new URL(url);
          valid =
            parsed.protocol === "https:" &&
            !parsed.username &&
            !parsed.password;
        } catch {
          /* Validation message below. */
        }
        if (!valid)
          throw new Error(
            "Odkaz na dokumentaci musí být platná HTTPS adresa bez přihlašovacích údajů.",
          );
      }
      const fields = {
        code: String(form.get("code")),
        name: String(form.get("name")),
        locationId: String(form.get("locationId")) || null,
      };
      const active = item ? form.get("active") === "on" : true;
      const fingerprint = JSON.stringify({
        ...fields,
        qrCode: qrCode.trim(),
        active,
      });
      let current = written;
      if (!current || current.fingerprint !== fingerprint) {
        const existing = written ?? item;
        const device = existing
          ? await updateDevice(existing.id, {
              ...fields,
              active,
              ...(qrCode.trim() ? { qrCode: qrCode.trim() } : {}),
              ...(qrChanged ? { qrChangeReason: qrReason.trim() } : {}),
              expectedVersion: existing.version,
            })
          : await createDevice({ ...fields, plantId, ...(qrCode.trim() ? { qrCode: qrCode.trim() } : {}) });
        current = {
          id: device.id,
          version: device.version,
          fingerprint: JSON.stringify({ ...fields, qrCode: device.qrCode ?? "", active }),
          qrCode: device.qrCode,
        };
        setWritten(current);
        setQrCode(device.qrCode ?? "");
        setQrReason("");
      }
      if (url) {
        savingDocument = true;
        if (operation.current?.url !== url)
          operation.current = { url, id: crypto.randomUUID() };
        await addDeviceDocument(current.id, {
          id: operation.current.id,
          title: "Dokumentace zařízení",
          url,
        });
      }
      saved();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Uložení se nezdařilo.";
      setError(
        savingDocument
          ? `Údaje zařízení byly uloženy. Odkaz nebyl potvrzen: ${message}`
          : message,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={item ? "Upravit zařízení" : "Nové zařízení"}
      className="device-editor"
      close={closeForm}
      closeDisabled={busy}
    >
      <form onSubmit={(e) => void submit(e)}>
        <fieldset disabled={busy}>
          <ErrorMessage message={error} />
          <Field label="Název zařízení *">
            <input
              name="name"
              required
              maxLength={160}
              defaultValue={item?.name}
              placeholder="Název zařízení"
            />
          </Field>
          <Field label="QR kód">
            <input
              name="qrCode"
              value={qrCode}
              onChange={(e) => setQrCode(e.target.value)}
              maxLength={40}
              required={!!(written ?? item)}
              placeholder="Zadejte vlastní kód, nebo se přidělí při uložení"
            />
          </Field>
          {qrChanged && <>
            <Field label="Důvod změny QR kódu *">
              <input name="qrChangeReason" value={qrReason} onChange={(e) => setQrReason(e.target.value)} required maxLength={1000} />
            </Field>
            <p>Po uložení původní štítek přestane fungovat. Dřívější ověření a výsledky zůstanou zachované.</p>
          </>}
          <Field label="Vložit odkaz na dokumentaci">
            <input
              name="documentUrl"
              type="url"
              maxLength={2000}
              placeholder="https://…"
            />
          </Field>
          <details className="device-extra-fields" open={!item}>
            <summary>Další údaje zařízení</summary>
            <Field label="Kód *">
              <input
                name="code"
                required
                maxLength={32}
                pattern={"[A-Za-z0-9_\\-]+"}
                defaultValue={item?.code}
                onInvalid={(e) =>
                  e.currentTarget.closest("details")?.setAttribute("open", "")
                }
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
              <label className="check">
                <input
                  name="active"
                  type="checkbox"
                  defaultChecked={item.active}
                />
                Aktivní
              </label>
            )}
          </details>
          <p className="device-field-note">* Povinné údaje</p>
          <footer className="form-actions">
            <button type="submit">{busy ? "Ukládám…" : "Uložit"}</button>
          </footer>
        </fieldset>
      </form>
    </Modal>
  );
}
