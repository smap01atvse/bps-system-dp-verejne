import { DeviceResources } from "../fieldwork/DeviceResources";
import { Modal } from "../../shared/components/ui";
import { useEffect, useState } from "react";
import { listDevices, listLocations } from "../../shared/api/api-client";
import { PagePanel } from "../../shared/components/PagePanel";
import { Icon } from "../../shared/components/ui";
import type { Location } from "../../shared/api/models";
import { DeviceForm } from "./DeviceForm";
type Device = Awaited<ReturnType<typeof listDevices>>[number];
export function DevicesPage({
  plantId,
  canManage,
}: {
  plantId: string;
  canManage: boolean;
}) {
  const [resources,setResources]=useState<Device>();
  const [devices, setDevices] = useState<Device[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [editor, setEditor] = useState<{ item?: Device }>();
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    void (
      plantId
        ? Promise.all([listDevices({ plantId }), listLocations({ plantId })])
        : Promise.resolve([[], []] as [Device[], Location[]])
    )
      .then(([d, l]) => {
        if (alive) {
          setDevices(d);
          setLocations(l);
        }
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
        title="Zařízení vybrané BPS"
        busy={busy}
        error={error}
        reload={reload}
        actions={
          canManage && (
            <button disabled={!plantId} onClick={() => setEditor({})}>
              Nové zařízení
            </button>
          )
        }
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Název</th>
                <th>QR kód</th>
                <th>Stav</th><th>Podklady</th>
                {canManage && <th>Akce</th>}
              </tr>
            </thead>
            <tbody>
              {devices.map((d) => (
                <tr key={d.id}>
                  <td><span className="name-with-icon"><img className="ui-icon" src="/icons/dokument_blue.svg" alt="" />{d.name}</span></td>
                  <td>{d.qrCode ?? "—"}</td>
                  <td>{d.active ? "Aktivní" : "Neaktivní"}</td><td><button className="text-button" onClick={()=>setResources(d)}>Dokumentace</button></td>
                  {canManage && (
                    <td>
                      <button
                        className="text-button"
                        aria-label={`Upravit zařízení ${d.name}`} title="Upravit zařízení"
                        onClick={() => setEditor({ item: d })}
                      >
                        <Icon name="edit" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!devices.length && (
          <p className="empty">
            {plantId ? "Žádná zařízení." : "Vyberte BPS."}
          </p>
        )}
      </PagePanel>
      {resources&&<Modal title={resources.name} close={()=>setResources(undefined)}><DeviceResources deviceId={resources.id} canManage={canManage&&resources.active}/></Modal>}
      {editor && (
        <DeviceForm
          item={editor.item}
          locations={locations}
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
