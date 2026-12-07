import {InspectionDetail} from "../features/inspections/InspectionDetail";
import { ServiceInspectionsPage } from "../features/service/ServiceInspectionsPage";
import { Outbox } from "../features/fieldwork/Outbox";
import { useEffect, useState } from "react";
import { listPlants } from "../shared/api/api-client";
import { ErrorMessage } from "../shared/components/ui";
import { AppHeader } from "./AppHeader";
import type { Me, Plant } from "../shared/api/models";
import {
  OperationsView,
  type OperationsTab,
} from "../views/operations/OperationsView";
import {
  TechnicalView,
  type TechnicalTab,
} from "../views/technical/TechnicalView";
export function Dashboard({ me }: { me: Me }) {
  const [link]=useState(()=>new URLSearchParams(window.location.search));
  const requestedPlant=link.get('plantId')??'';
  const reportLink=link.get('reportId')??'';
  const serviceLink=link.get('serviceInspectionId')??'';
  const [openReport,setOpenReport]=useState(/^[0-9a-f-]{36}$/i.test(reportLink)?reportLink:undefined);
  const canOperate = me.roleCode !== "OPERATOR";
  const [view, setView] = useState<"technical" | "operations" | "service">(
    canOperate ? "operations" : "technical",
  );
  const [operationsTab, setOperationsTab] = useState<OperationsTab>(serviceLink?"faults":reportLink?"inspections":"tasks");
  const [technicalTab, setTechnicalTab] = useState<TechnicalTab>("daily-plan");
  const [plants, setPlants] = useState<Plant[]>(me.plants);
  const [plantId, setPlantId] = useState(me.plants[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    void listPlants()
      .then((p) => {
        if (alive) {setPlants(p);if(requestedPlant&&p.some(x=>x.id===requestedPlant))setPlantId(requestedPlant);}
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
  }, [refresh]);
  const reload = () => setRefresh((v) => v + 1);
  return (
    <>
      <AppHeader view={view} setView={setView} roleCode={me.roleCode} displayName={me.displayName} onError={setError} />
      <main className="workspace">
        <div className="plant-bar">
          <label>
            Lokace:{" "}
            <select
              aria-label="Vybraná BPS"
              value={plantId}
              onChange={(e) => setPlantId(e.target.value)}
            >
              <option value="">Vyberte BPS</option>
              {plants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.active ? "" : " (neaktivní)"}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Outbox />
        <ErrorMessage message={error} />
        {view === "service" ? <ServiceInspectionsPage key={plantId} plantId={plantId} actorName={me.displayName} timeZone={plants.find((p) => p.id === plantId)?.timeZone ?? "UTC"}/> : view === "technical" ? (
          <TechnicalView
            me={me}
            timeZone={plants.find((p) => p.id === plantId)?.timeZone ?? "UTC"}
            plantId={plantId}
            tab={technicalTab}
            setTab={setTechnicalTab}
          />
        ) : (
          <OperationsView
            me={me}
            plants={plants}
            plantId={plantId}
            tab={operationsTab}
            setTab={setOperationsTab}
            busy={busy}
            error={error}
            initialServiceId={/^[0-9a-f-]{36}$/i.test(serviceLink)?serviceLink:undefined}
            reload={reload}
          />
        )}
      {canOperate&&openReport&&plantId===requestedPlant&&<InspectionDetail id={openReport} close={()=>setOpenReport(undefined)}/>}
      </main>
    </>
  );
}
