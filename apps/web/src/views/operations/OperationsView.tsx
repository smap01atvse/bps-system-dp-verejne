import {ReportingPage} from "../../features/reporting/ReportingPage";
import {Notices} from "../../features/reporting/Notices";
import { ServiceInspectionHistory } from "../../features/service/ServiceInspectionHistory";
import { AuditPage } from "../../features/audit/AuditPage";
import { InspectionsPage } from "../../features/inspections/InspectionsPage";
import { ReadingsPage } from "../../features/readings/ReadingsPage";
import { TasksPage } from "../../features/tasks/TasksPage";
import { DevicesPage } from "../../features/devices/DevicesPage";
import { TaskGroupsPage } from "../../features/task-groups/TaskGroupsPage";
import { UsersPage } from "../../features/users/UsersPage";
import { PlantsPage } from "../../features/plants/PlantsPage";
import { LocationsPage } from "../../features/locations/LocationsPage";
import type { Me, Plant } from "../../shared/api/models";
import { OperationsNavigation } from "./OperationsNavigation";
export type OperationsTab =
  | "faults"
  | "tasks"
  | "inspections"
  | "task-groups"
  | "devices"
  | "users"
  | "plants"
  | "locations"
  | "readings"
  | "audit"
  | "reporting"
  | "notices";
export function OperationsView({
  me,
  plants,
  plantId,
  tab,
  setTab,
  busy,
  error,
  reload,
  initialServiceId,
}: {
  me: Me;
  plants: Plant[];
  plantId: string;
  tab: OperationsTab;
  setTab: (tab: OperationsTab) => void;
  busy: boolean;
  error: string;
  reload: () => void;
  initialServiceId?:string;
}) {
  const admin = me.roleCode === "ADMIN";
  const manager = admin || me.roleCode === "MANAGER";
  const canManage = admin || me.roleCode === "SUPERVISOR";
  return (
    <div className={`operations-view${tab === "tasks" ? " operations-tasks" : ""}`}>
      <h1>
        <img src="/icons/technik_blue.svg" alt="" />
        Správa kontrol a reportů
      </h1>
      <OperationsNavigation roleCode={me.roleCode} tab={tab} setTab={setTab} />
      {tab === "reporting" && ["ADMIN","MANAGER","SUPERVISOR"].includes(me.roleCode) && <ReportingPage key={plantId} plantId={plantId} timeZone={plants.find(p=>p.id===plantId)?.timeZone} canExport={manager}/>}
      {tab === "notices" && <Notices key={plantId} plantId={plantId} timeZone={plants.find(p=>p.id===plantId)?.timeZone} manage/>}
      {tab === "users" && manager && (
        <UsersPage key={plantId} me={me} plants={plants} plantId={plantId} />
      )}
      {tab === "plants" && (
        <PlantsPage
          plants={plants}
          admin={admin}
          busy={busy}
          error={error}
          reload={reload}
        />
      )}
      {tab === "locations" && (
        <LocationsPage key={plantId} plantId={plantId} admin={admin} />
      )}
      {tab === "devices" && (
        <DevicesPage key={plantId} plantId={plantId} canManage={canManage} />
      )}
      {tab === "task-groups" && (
        <TaskGroupsPage
          key={plantId}
          plantId={plantId}
          canManage={canManage}
          canAssign={me.roleCode !== "OPERATOR"}
        />
      )}
      {tab === "tasks" && (
        <TasksPage key={plantId} plantId={plantId} canManage={canManage} />
      )}
      {tab === "faults" && <ServiceInspectionHistory initialId={initialServiceId} key={plantId} plantId={plantId} plantName={plants.find(p=>p.id===plantId)?.name} timeZone={plants.find(p=>p.id===plantId)?.timeZone}/>}
      {tab === "inspections" && (
        <InspectionsPage key={plantId} plantId={plantId} canReview={me.roleCode!=="OPERATOR"} />
      )}
      {tab === "readings" && (
        <ReadingsPage key={plantId} plantId={plantId} timeZone={plants.find((p) => p.id === plantId)?.timeZone ?? "UTC"} canCorrect={canManage} />
      )}
      {tab === "audit" && ["ADMIN", "SUPERVISOR", "MANAGER"].includes(me.roleCode) && (
        <AuditPage key={plantId} plantId={plantId} admin={admin} />
      )}
    </div>
  );
}
