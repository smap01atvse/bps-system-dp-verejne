import { useState, type FormEvent } from "react";
import { Modal, Field, ErrorMessage } from "../../shared/components/ui";
import type { Plant, User } from "../../shared/api/models";
import { updateMembership } from "../../shared/api/api-client";
export function MembershipForm({
  item,
  plants,
  plantId,
  close,
  saved,
}: {
  item: User;
  plants: Plant[];
  plantId: string;
  close: () => void;
  saved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [memberPlant, setMemberPlant] = useState(
    plantId || plants[0]?.id || "",
  );
  const [memberActive, setMemberActive] = useState(
    !!item.memberships.find((m) => m.plantId === (plantId || plants[0]?.id))
      ?.active,
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await updateMembership(item.id, memberPlant, {
        active: memberActive,
        expectedVersion: item.version,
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
      title="Přístup uživatele k BPS"
      close={() => {
        if (!busy) close();
      }}
    >
      <form onSubmit={(e) => void submit(e)}>
        <fieldset disabled={busy}>
          <ErrorMessage message={error} />
          <p>{item.displayName}</p>
          <Field label="BPS">
            <select
              value={memberPlant}
              onChange={(e) => {
                setMemberPlant(e.target.value);
                setMemberActive(
                  !!item.memberships.find((m) => m.plantId === e.target.value)
                    ?.active,
                );
              }}
              required
            >
              <option value="">Vyberte BPS</option>
              {plants
                .filter((p) => p.active)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </Field>
          <label className="check">
            <input
              type="checkbox"
              checked={memberActive}
              onChange={(e) => setMemberActive(e.target.checked)}
            />
            Povolený přístup
          </label>
          <p className="hint">Uloží se pouze přístup k vybrané BPS.</p>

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
