import {Notices} from "../../features/reporting/Notices";
import { DailyPlanPage } from "../../features/executions/DailyPlanPage";
import { InspectionsPage } from "../../features/inspections/InspectionsPage";
import { ReadingsPage } from "../../features/readings/ReadingsPage";
import type { Me } from "../../shared/api/models";
export type TechnicalTab = "daily-plan" | "inspections" | "readings";
export function TechnicalView({
  me,
  timeZone,
  plantId,
  tab,
  setTab,
}: {
  me: Me;
  timeZone: string;
  plantId: string;
  tab: TechnicalTab;
  setTab: (tab: TechnicalTab) => void;
}) {
  return (
    <div className="technical-view">
      <div className="technical-heading">
        <h1>
          {tab === "daily-plan"
            ? "Seznam kontrol"
            : tab === "inspections"
              ? "Historie kontrol"
              : "Odečty motohodin"}
        </h1>
        <nav className="technical-tools" aria-label="Technický pohled">
          {(
            [
              ["daily-plan", "Denní plán"],
              ["readings", "Historie motohodin"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              className="text-button"
              aria-current={tab === key ? "page" : undefined}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>
      {tab === "daily-plan" && <Notices key={`notices-${plantId}`} plantId={plantId} timeZone={timeZone}/>}
      {tab === "daily-plan" && (
        <DailyPlanPage
          key={plantId}
          plantId={plantId}
          actorId={me.id}
          ownOnly
        />
      )}
      {tab === "inspections" && (
        <InspectionsPage key={plantId} plantId={plantId} />
      )}
      {tab === "readings" && (
        <ReadingsPage
          key={plantId}
          plantId={plantId}
          timeZone={timeZone}
          canCorrect={["ADMIN", "SUPERVISOR"].includes(me.roleCode)}
        />
      )}
    </div>
  );
}
