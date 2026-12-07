import { useEffect, useState } from "react";
import { listTaskGroups } from "../../shared/api/api-client";
import { PagePanel } from "../../shared/components/PagePanel";
import { Icon } from "../../shared/components/ui";
import { TaskGroupForm } from "./TaskGroupForm";
import { AssignmentForm } from "./AssignmentForm";
type Group = Awaited<ReturnType<typeof listTaskGroups>>[number];
export function TaskGroupsPage({
  plantId,
  canManage,
  canAssign,
}: {
  plantId: string;
  canManage: boolean;
  canAssign: boolean;
}) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [editor, setEditor] = useState<
    { kind: "group"; item?: Group } | { kind: "assignment"; item: Group }
  >();
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    void (plantId ? listTaskGroups({ plantId }) : Promise.resolve([]))
      .then((g) => {
        if (alive) setGroups(g);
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
  const saved = () => {
    setEditor(undefined);
    reload();
  };
  return (
    <>
      <PagePanel
        title="Kontrolní okruhy vybrané BPS"
        busy={busy}
        error={error}
        reload={reload}
        actions={
          canManage && (
            <button
              disabled={!plantId}
              onClick={() => setEditor({ kind: "group" })}
            >
              Nový okruh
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
                {(canManage || canAssign) && <th>Akce</th>}
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.id}>
                  <td>{g.code}</td>
                  <td>{g.name}</td>
                  <td>{g.active ? "Aktivní" : "Neaktivní"}</td>
                  {(canManage || canAssign) && (
                    <td className="actions">
                      {canManage && (
                        <button
                          className="text-button"
                          onClick={() => setEditor({ kind: "group", item: g })}
                        >
                          <Icon name="edit" />
                          Upravit
                        </button>
                      )}
                      {canAssign && (
                        <button
                          className="text-button"
                          onClick={() =>
                            setEditor({ kind: "assignment", item: g })
                          }
                        >
                          Rozpis vykonavatelů
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!groups.length && (
          <p className="empty">
            {plantId ? "Žádné kontrolní okruhy." : "Vyberte BPS."}
          </p>
        )}
      </PagePanel>
      {editor?.kind === "group" && (
        <TaskGroupForm
          item={editor.item}
          plantId={plantId}
          close={() => setEditor(undefined)}
          saved={saved}
        />
      )}
      {editor?.kind === "assignment" && (
        <AssignmentForm
          groupId={editor.item.id}
          groupName={editor.item.name}
          active={editor.item.active}
          close={() => setEditor(undefined)}
          saved={saved}
        />
      )}
    </>
  );
}
