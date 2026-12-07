import type { OperationsTab } from "./OperationsView";
export function OperationsNavigation({
  roleCode,
  tab,
  setTab,
}: {
  roleCode: string;
  tab: OperationsTab;
  setTab: (tab: OperationsTab) => void;
}) {
  const primary: [OperationsTab, string][] = [
    ...(["ADMIN","MANAGER","SUPERVISOR"].includes(roleCode)?[["reporting","Přehledy a exporty"] as [OperationsTab,string]]:[]),
    ["tasks", "Seznam kontrol"],
    ["inspections", "Reporty"],
    ["faults", "Servisní inspekce"],
    ["task-groups", "Okruhy úkolů"],
    ["devices", "Zařízení"],
    ["notices", "Provozní sdělení"],
  ];
  const additional: [OperationsTab, string][] = [
    ...(["ADMIN", "MANAGER"].includes(roleCode)
      ? [["users", "Správa uživatelů"] as [OperationsTab, string]]
      : []),
    ["readings", "Odečty motohodin"],
    ["plants", "Bioplynové stanice"],
    ["locations", "Lokality"],
    ...(["ADMIN", "SUPERVISOR", "MANAGER"].includes(roleCode)
      ? [["audit", "Audit změn"] as [OperationsTab, string]]
      : []),
  ];
  return (
    <div className="operations-navigation">
      <nav className="tabs" aria-label="Správa provozu">
        {[...primary, ...additional].map(([key, label]) => (
          <button key={key} aria-current={tab === key ? "page" : undefined}
            onClick={(event) => {
              setTab(key);
              event.currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest" });
            }}>
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
