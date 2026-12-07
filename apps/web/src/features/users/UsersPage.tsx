import { Icon } from "../../shared/components/ui";
import { useEffect, useState } from "react";
import { PagePanel } from "../../shared/components/PagePanel";
import type { Plant, User, UserPage, Me } from "../../shared/api/models";
import { listUsers } from "../../shared/api/api-client";
import { roleLabels } from "../../shared/components/ui";
import { UserForm } from "./UserForm";
import { MembershipForm } from "./MembershipForm";
export function UsersPage({
  me,
  plants,
  plantId,
}: {
  me: Me;
  plants: Plant[];
  plantId: string;
}) {
  const admin = me.roleCode === "ADMIN";
  const [users, setUsers] = useState<UserPage>({
    items: [],
    total: 0,
    page: 1,
  });
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState<
    { kind: "user"; item?: User } | { kind: "membership"; item: User }
  >();
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    void listUsers({ page, plantId: plantId || undefined })
      .then((u) => {
        if (alive) setUsers(u);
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
  }, [plantId, page, refresh]);
  const reload = () => setRefresh((v) => v + 1);
  const saved = () => {
    setEditor(undefined);
    reload();
  };
  return (
    <>
      <PagePanel
        title="Uživatelé"
        busy={busy}
        error={error}
        reload={reload}
        actions={
          <button onClick={() => setEditor({ kind: "user" })}>
            Nový uživatel
          </button>
        }
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Jméno</th>
                <th>Role</th>
                <th>Stav</th>
                <th>Akce</th>
              </tr>
            </thead>
            <tbody>
              {users.items.map((u) => (
                <tr key={u.id}>
                  <td>{u.displayName || "Bez jména"}</td>
                  <td>{roleLabels[u.roleCode]}</td>
                  <td>{u.active ? "Aktivní" : "Neaktivní"}</td>
                  <td className="actions">
                    {u.editable && (
                      <button
                        className="text-button"
                        onClick={() => setEditor({ kind: "user", item: u })}
                      >
                        <Icon name="edit" />
                        Upravit
                      </button>
                    )}
                    {u.roleCode !== "ADMIN" &&
                      (admin ||
                        (u.id !== me.id &&
                          ["OPERATOR", "SUPERVISOR", "TECHNICIAN"].includes(
                            u.roleCode,
                          ))) && (
                        <button
                          className="text-button"
                          onClick={() =>
                            setEditor({ kind: "membership", item: u })
                          }
                        >
                          Přístup k BPS
                        </button>
                      )}
                    {!u.editable && (
                      <small>Globální změny provádí administrátor</small>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!users.items.length && (
          <p className="empty">Žádní dostupní uživatelé.</p>
        )}
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Předchozí
          </button>
          <span>
            {page} / {Math.max(1, Math.ceil(users.total / 25))}
          </span>
          <button
            disabled={page * 25 >= users.total}
            onClick={() => setPage((p) => p + 1)}
          >
            Další
          </button>
        </div>
      </PagePanel>
      {editor?.kind === "user" && (
        <UserForm
          item={editor.item}
          plants={plants}
          admin={admin}
          close={() => setEditor(undefined)}
          saved={saved}
        />
      )}
      {editor?.kind === "membership" && (
        <MembershipForm
          item={editor.item}
          plants={plants}
          plantId={plantId}
          close={() => setEditor(undefined)}
          saved={saved}
        />
      )}
    </>
  );
}
