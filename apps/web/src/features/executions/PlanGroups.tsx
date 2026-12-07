import { QrIcon } from "../fieldwork/QrIcon";
import type { ScanTarget } from "../fieldwork/DeviceScanDialog";
import { getDailyPlan } from "../../shared/api/api-client";
import { OutcomeBadge } from "../../shared/components/OutcomeBadge";
type Group = Awaited<ReturnType<typeof getDailyPlan>>["groups"][number];
const assignmentLabels = {
  ASSIGNED: "Přiřazeno",
  UNASSIGNED: "Nepřiřazeno — zahájení blokováno",
  UNAVAILABLE: "Vykonavatel nemá aktivní přístup",
  AMBIGUOUS: "Nejednoznačné přiřazení — zahájení blokováno",
};
export function PlanGroups({
  groups,
  starting,
  open,
  openTask,
  scanDevice,
  selectedDevice,
  actorId,
}: {
  groups: Group[];
  actorId?: string;
  selectedDevice?: ScanTarget;
  scanDevice?: (group: Group, deviceId: string) => void;
  starting: boolean;
  open: (group: Group) => void;
  openTask: (group: Group, taskId: string) => void;
}) {
  return (
    <div className="plan-groups">
      {groups.map((g, index) => {
        const devices = [...new Set(g.items.map((i) => i.deviceId))].map(
          (id) => ({
            id,
            name: g.items.find((i) => i.deviceId === id)!.deviceName,
            items: g.items.filter((i) => i.deviceId === id),
          }),
        );
        return (
          <details
            className="plan-group"
            key={`${g.id}:${selectedDevice?.groupId === g.id ? selectedDevice.deviceId : ""}`}
            open={selectedDevice?.groupId === g.id || index === 0}
          >
            <summary>
              <span>
                {g.name}
                <small>
                  <img src="/icons/povinny_orange.svg" alt="" />
                  {g.summary.required} povinných
                </small>
              </span>
              <span className="group-count">
                kontrol: {g.summary.documented}/{g.summary.total}
                <i className="chevron" />
              </span>
            </summary>
            <div className="group-content">
              <p className="assignment-note">
                {assignmentLabels[g.assignmentStatus]}
                {g.performerName ? ` · ${g.performerName}` : ""}
                {g.state === "READY"
                  ? " · Dokončeno"
                  : g.state === "SUBMITTED"
                    ? " · Odesláno"
                    : ""}
              </p>
              {devices.map((device, j) => {
                const locked =
                  g.qrRequired === true &&
                  (g.canStart ||
                    (g.state === "DRAFT" && g.performerId === actorId)) &&
                  !(g.verifiedDeviceIds ?? []).includes(device.id);
                return (
                  <details
                    className={`device-group ${locked ? "device-locked" : ""}`}
                    key={device.id}
                    open={
                      !locked &&
                      (selectedDevice?.deviceId === device.id || j === 0)
                    }
                  >
                    <summary
                      id={`plan-device-${g.id}-${device.id}`}
                      onClick={(event) => {
                        if (locked) {
                          event.preventDefault();
                          scanDevice?.(g, device.id);
                        }
                      }}
                    >
                      <span>
                        <img src="/icons/dokument_blue.svg" alt="" />
                        {device.name}
                      </span>
                      <span className="group-count">
                        {device.items.filter((i) => i.result?.outcome).length}/
                        {device.items.length}
                        {locked ? (
                          <span className="device-qr-mark">
                            <QrIcon />
                            <span className="sr-only">
                              Ověřit zařízení pomocí QR
                            </span>
                          </span>
                        ) : (
                          <i className="chevron" />
                        )}
                      </span>
                    </summary>
                    {!locked && (
                      <div className="device-tasks">
                        {device.items.map((item) => (
                          <button
                            className="task-row"
                            key={item.taskId}
                            disabled={
                              starting || (!g.canStart && !g.executionId)
                            }
                            onClick={() => openTask(g, item.taskId)}
                          >
                            <span>{item.definition.name}</span>
                            <span className="task-row-status">
                              {item.required && (
                                <img
                                  src="/icons/povinny_orange.svg"
                                  alt="Povinná kontrola"
                                />
                              )}
                              <OutcomeBadge outcome={item.result?.outcome} />
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </details>
                );
              })}
              {!g.items.length && (
                <p className="empty">Na tento den nejsou naplánované úkoly.</p>
              )}
              <div className="group-actions">
                {(g.canStart || g.executionId) && (
                  <button
                    className="text-button"
                    disabled={starting}
                    onClick={() => open(g)}
                  >
                    {g.executionId
                      ? "Přehled okruhu"
                      : starting
                        ? "Zahajuji…"
                        : "Zahájit okruh"}
                  </button>
                )}
              </div>
            </div>
          </details>
        );
      })}
    </div>
  );
}
