import { useState, type FormEvent } from "react";
import {
  Modal,
  Field,
  ErrorMessage,
  roleLabels,
} from "../../shared/components/ui";
import type { Plant, User } from "../../shared/api/models";
import { createUser, updateUser } from "../../shared/api/api-client";
export function UserForm({
  item,
  close,
  saved,
  plants,
  admin,
}: {
  item?: User;
  close: () => void;
  saved: () => void;
  plants: Plant[];
  admin: boolean;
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
        displayName: String(f.get("displayName")),
        roleCode: f.get("roleCode") as User["roleCode"],
      };
      if (item)
        await updateUser(item.id, {
          ...fields,
          active: f.get("active") === "on",
          expectedVersion: item.version,
        });
      else
        await createUser({
          ...fields,
          objectId: String(f.get("objectId")),
          plantIds: f.getAll("plantIds").map(String),
        });
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba připojení.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={`${item ? "Úprava" : "Vytvoření"} uživatele`}
      close={() => {
        if (!busy) close();
      }}
    >
      <form onSubmit={(e) => void submit(e)}>
        <fieldset disabled={busy}>
          <ErrorMessage message={error} />{" "}
          <Field label="Jméno">
            <input
              name="displayName"
              defaultValue={item?.displayName}
              required
              maxLength={160}
            />
          </Field>
          {!item && (
            <Field label="Object ID uživatele v Microsoft Entra">
              <input name="objectId" required pattern={"[0-9a-fA-F\\-]{36}"} />
              <small>
                Přesný identifikátor z firemního adresáře, nikoli e-mail.
              </small>
            </Field>
          )}
          <Field label="Role">
            <select name="roleCode" defaultValue={item?.roleCode ?? "OPERATOR"}>
              {Object.entries(roleLabels)
                .filter(([key]) => admin || !["ADMIN", "MANAGER"].includes(key))
                .map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
            </select>
          </Field>
          {!item && (
            <div className="membership-list">
              <p>Přiřazené BPS</p>
              {plants
                .filter((p) => p.active)
                .map((p) => (
                  <label className="check" key={p.id}>
                    <input type="checkbox" name="plantIds" value={p.id} />
                    {p.name}
                  </label>
                ))}
              <small>
                Administrátor má globální přístup; BPS mu nevybírejte.
              </small>
            </div>
          )}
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
