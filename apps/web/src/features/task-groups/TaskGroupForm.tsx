import { useState, type FormEvent } from "react";
import {
  createTaskGroup,
  updateTaskGroup,
  listTaskGroups,
} from "../../shared/api/api-client";
import { Modal, Field, ErrorMessage } from "../../shared/components/ui";
type Group = Awaited<ReturnType<typeof listTaskGroups>>[number];
export function TaskGroupForm({
  item,
  plantId,
  close,
  saved,
}: {
  item?: Group;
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
      };
      if (item)
        await updateTaskGroup(item.id, {
          ...fields,
          active: f.get("active") === "on",
          expectedVersion: item.version,
        });
      else await createTaskGroup({ ...fields, plantId });
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba připojení.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={item ? "Úprava okruhu" : "Nový kontrolní okruh"}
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
              pattern={"[A-Za-z0-9_\\-]+"}
              maxLength={32}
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
