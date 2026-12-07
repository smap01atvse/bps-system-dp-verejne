import { Icon } from "../../shared/components/ui";
import { useState } from "react";
import { PagePanel } from "../../shared/components/PagePanel";
import type { Plant } from "../../shared/api/models";
import { PlantForm } from "./PlantForm";
export function PlantsPage({
  plants,
  admin,
  busy,
  error,
  reload,
}: {
  plants: Plant[];
  admin: boolean;
  busy: boolean;
  error: string;
  reload: () => void;
}) {
  const [editor, setEditor] = useState<{ item?: Plant }>();
  return (
    <>
      <PagePanel
        title="Bioplynové stanice"
        busy={busy}
        error={error}
        reload={reload}
        actions={
          admin && <button onClick={() => setEditor({})}>Nová BPS</button>
        }
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Kód</th>
                <th>Název</th>
                <th>Časová zóna</th>
                <th>Stav</th>
                {admin && <th>Akce</th>}
              </tr>
            </thead>
            <tbody>
              {plants.map((p) => (
                <tr key={p.id}>
                  <td>{p.code}</td>
                  <td>{p.name}</td>
                  <td>{p.timeZone}</td>
                  <td>{p.active ? "Aktivní" : "Neaktivní"}</td>
                  {admin && (
                    <td>
                      <button
                        className="text-button"
                        onClick={() => setEditor({ item: p })}
                      >
                        <Icon name="edit" />
                        Upravit
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {!plants.length && <p className="empty">Žádné dostupné BPS.</p>}
        </div>
      </PagePanel>
      {editor && (
        <PlantForm
          item={editor.item}
          close={() => setEditor(undefined)}
          saved={() => {
            setEditor(undefined);
            reload();
          }}
        />
      )}
    </>
  );
}
