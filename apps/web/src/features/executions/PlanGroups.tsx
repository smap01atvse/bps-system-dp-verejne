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
}: {
  groups: Group[];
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
          <details className="plan-group" key={g.id} open={index === 0}>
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
              {devices.map((device, j) => (
                <details
                  className="device-group"
                  key={device.id}
                  open={j === 0}
                >
                  <summary>
                    <span>
                      <img src="/icons/dokument_blue.svg" alt="" />
                      {device.name}
                    </span>
                    <span className="group-count">
                      {device.items.filter((i) => i.result?.outcome).length}/
                      {device.items.length}
                      <i className="chevron" />
                    </span>
                  </summary>
                  <div className="device-tasks">
                    {device.items.map((item) => (
                      <button
                        className="task-row"
                        key={item.taskId}
                        disabled={starting || (!g.canStart && !g.executionId)}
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
                </details>
              ))}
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
                      ? "Detail výkonu"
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
