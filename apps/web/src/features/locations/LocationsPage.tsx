import { Icon } from "../../shared/components/ui";
import { useEffect, useState } from "react";
import { PagePanel } from "../../shared/components/PagePanel";
import type { Location } from "../../shared/api/models";
import { listLocations } from "../../shared/api/api-client";
import { LocationForm } from "./LocationForm";
export function LocationsPage({
  plantId,
  admin,
}: {
  plantId: string;
  admin: boolean;
}) {
  const [locations, setLocations] = useState<Location[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState<{ item?: Location }>();
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    setLocations([]);
    void (plantId ? listLocations({ plantId }) : Promise.resolve([]))
      .then((l) => {
        if (alive) setLocations(l);
      })
      .catch((e) => {
        if (alive)
          setError(e instanceof Error ? e.message : "Chyba připojení.");
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [plantId, refresh]);
  const reload = () => setRefresh((v) => v + 1);
  return (
    <>
      <PagePanel
        title="Lokality vybrané BPS"
        busy={busy}
        error={error}
        reload={reload}
        actions={
          admin && (
            <button disabled={!plantId} onClick={() => setEditor({})}>
              Nová lokalita
            </button>
          )
        }
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Kód</th>
                <th>Název</th>
                <th>Stav</th>
                {admin && <th>Akce</th>}
              </tr>
            </thead>
            <tbody>
              {locations.map((l) => (
                <tr key={l.id}>
                  <td>{l.code}</td>
                  <td>{l.name}</td>
                  <td>{l.active ? "Aktivní" : "Neaktivní"}</td>
                  {admin && (
                    <td>
                      <button
                        className="text-button"
                        onClick={() => setEditor({ item: l })}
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
          {!locations.length && (
            <p className="empty">
              {plantId ? "Žádné lokality." : "Vyberte BPS."}
            </p>
          )}
        </div>
      </PagePanel>
      {editor && (
        <LocationForm
          item={editor.item}
          plantId={plantId}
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
