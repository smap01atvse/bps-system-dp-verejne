import { outcomeLabels } from "../../shared/components/OutcomeBadge";
import { Pagination } from "../../shared/components/Pagination";
import { useEffect, useState } from "react";
import {
  listTasks,
  listDevices,
  listTaskGroups,
  scheduleTaskTomorrow,
} from "../../shared/api/api-client";
import { PagePanel } from "../../shared/components/PagePanel";
import { TaskForm } from "./TaskForm";
import { TaskHistory } from "./TaskHistory";
import { ErrorMessage, Modal } from "../../shared/components/ui";
type Data = Awaited<ReturnType<typeof listTasks>>;
type Task = Data["items"][number];
function frequency(task: Task) {
  const version = task.currentVersion ?? task.latestVersion;
  if (version.scheduleKind === "ONCE") return "Jednorázově";
  const count = version.intervalCount;
  const units: Record<string, [string, string, string]> = {
    DAY: ["Každý den", "dny", "dní"],
    WEEK: ["Každý týden", "týdny", "týdnů"],
    MONTH: ["Každý měsíc", "měsíce", "měsíců"],
    YEAR: ["Každý rok", "roky", "let"],
  };
  const unit = units[version.intervalUnit ?? ""];
  if (!unit || !count) return "—";
  if (count === 1) return unit[0];
  return count <= 4 ? `Každé ${count} ${unit[1]}` : `Každých ${count} ${unit[2]}`;
}
export function TasksPage({
  plantId,
  canManage,
}: {
  plantId: string;
  canManage: boolean;
}) {
  const [data, setData] = useState<Data>();
  const [devices, setDevices] = useState<
    Awaited<ReturnType<typeof listDevices>>
  >([]);
  const [groups, setGroups] = useState<
    Awaited<ReturnType<typeof listTaskGroups>>
  >([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [required, setRequired] = useState<""|"required"|"optional">("");
  const [lastCheck, setLastCheck] = useState<""|"today"|"week"|"month"|"never">("");
  const [taskGroupId, setTaskGroupId] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [tomorrow, setTomorrow] = useState<Task>();
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => { setSearchQuery(search.trim()); setPage(1); }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState<{ task?: Task }>();
  const [history, setHistory] = useState<string>();
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    setData(undefined);
    if (!plantId) {
      setBusy(false);
      return;
    }
    void Promise.all([
      listTasks({ plantId, page, pageSize, search: searchQuery || undefined, required: required || undefined, lastCheck: lastCheck || undefined, taskGroupId:taskGroupId || undefined, deviceId:deviceId || undefined }),
      listDevices({ plantId }),
      listTaskGroups({ plantId }),
    ])
      .then(([d, devices, groups]) => {
        if (alive) {
          setData(d);
          setPage(d.page);
          setDevices(devices);
          setGroups(groups);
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
  }, [plantId, page, pageSize, searchQuery, required, lastCheck, taskGroupId, deviceId, refresh]);
  const reload = () => setRefresh((v) => v + 1);
  async function schedule() {
    if (!tomorrow || !data) return;
    setScheduling(true); setScheduleError("");
    try {
      const result = await scheduleTaskTomorrow(tomorrow.id,{expectedDate:data.today});
      setMessage(`${result.postponed ? "Kontrola byla přesunuta" : "Kontrola byla naplánována"} na ${new Date(`${result.date}T00:00:00Z`).toLocaleDateString("cs-CZ",{timeZone:"UTC"})}.`);
      setTomorrow(undefined); reload();
    } catch (e) { setScheduleError(e instanceof Error ? e.message : "Změna plánu se nezdařila."); }
    finally { setScheduling(false); }
  }
  return (
    <div className="tasks-page">
      {canManage && <button className="catalog-new-control" disabled={!plantId || !data || busy} onClick={()=>setEditor({})}>Nová kontrola</button>}
      <PagePanel
        title="Seznam kontrol"
        catalog
        busy={busy}
        error={error}
        reload={reload}
        summary={data && <span className="catalog-range">{data.total ? (data.page-1)*pageSize+1 : 0}–{Math.min(data.page*pageSize,data.total)}/{data.total}</span>}
        filters={<div className="task-filters" aria-label="Filtry kontrol">
          <label className="search-filter"><span className="sr-only">Název nebo QR kód</span><input type="search" maxLength={160} placeholder="Název nebo QR kód" value={search} onChange={e=>setSearch(e.target.value)} /><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg></label>
          <select aria-label="Povinnost" value={required} onChange={e=>{setRequired(e.target.value as typeof required);setPage(1);}}><option value="">Povinnost</option><option value="required">Povinné</option><option value="optional">Nepovinné</option></select>
          <select aria-label="Poslední kontrola" value={lastCheck} onChange={e=>{setLastCheck(e.target.value as typeof lastCheck);setPage(1);}}><option value="">Poslední kontrola</option><option value="today">Dnes</option><option value="week">Posledních 7 dní</option><option value="month">Posledních 30 dní</option><option value="never">Zatím neprovedeno</option></select>
          <select aria-label="Filtr okruhu úkolů" value={taskGroupId} onChange={e=>{setTaskGroupId(e.target.value);setPage(1);}}><option value="">Okruh úkolů</option>{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select>
          <select aria-label="Filtr zařízení" value={deviceId} onChange={e=>{setDeviceId(e.target.value);setPage(1);}}><option value="">Zařízení</option>{devices.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <select aria-label="Kontrol na stránku" value={pageSize} onChange={e=>{setPageSize(Number(e.target.value));setPage(1);}}>{[20,50,100].map(n=><option key={n} value={n}>{n} na stránku</option>)}</select>
        </div>}
      >
        <div className="table-scroll">
          <table className="tasks-table">
            <thead>
              <tr>
                <th>Kontrola</th>
                <th>Aktivní</th>
                <th>Stav</th>
                <th>Poslední kontrola</th>
                <th>Frekvence</th>
                <th>Akce</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((t) => (
                <tr key={t.id}>
                  <td><span className="name-with-icon">
                    <span className="required-marker">{(t.currentVersion ?? t.latestVersion).required && <img className="ui-icon" src="/icons/povinny_orange.svg" alt="Povinná kontrola" />}</span>
                    <span>{t.currentVersion?.name ?? t.latestVersion.name}</span>
                  </span></td>
                  <td><img className="ui-icon" src={`/icons/${t.currentVersion?.enabled ? "aktivni" : "neaktivni"}.svg`} alt={t.currentVersion?.enabled ? "Aktivní" : "Neaktivní"} /></td>
                  <td>{t.lastResult ? <span className={`outcome-${t.lastResult.outcome}`} title={outcomeLabels[t.lastResult.outcome]}><span className="status-square" role="img" aria-label={outcomeLabels[t.lastResult.outcome]} /></span> : "—"}</td>
                  <td>{t.lastResult ? new Date(t.lastResult.observedAt).toLocaleDateString("cs-CZ", {timeZone: data.timeZone}) : "—"}</td>
                  <td title={!t.currentVersion ? `Nastavení účinné od ${new Date(`${t.latestVersion.effectiveFromDate}T00:00:00Z`).toLocaleDateString("cs-CZ", {timeZone: "UTC"})}` : undefined}>{frequency(t)}</td>
                  <td className="task-actions">
                    <button
                      className="text-button"
                      aria-label="Historie kontroly"
                      title="Historie kontroly"
                      onClick={() => setHistory(t.id)}
                    >
                      <img className="ui-icon" src="/icons/vyplneno_blue.svg" alt="" />
                    </button>
                    {canManage && (
                      <button
                        className="text-button"
                        aria-label="Upravit kontrolu"
                        title="Upravit kontrolu"
                        onClick={() => setEditor({ task: t })}
                      >
                        <img className="ui-icon" src="/icons/upravit_blue.svg" alt="" />
                      </button>
                    )}
                    {canManage && <button className="text-button" aria-label="Provést zítra" title={t.scheduledTomorrow ? "Již naplánováno na zítra" : "Provést zítra"} disabled={busy || t.scheduledTomorrow} onClick={()=>{setTomorrow(t);setScheduleError("");setMessage("");}}><img className="ui-icon" src="/icons/provest_zitra_blue.svg" alt="" /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data?.items.length && (
          <p className="empty">
            {plantId ? "Žádné definice úkolů." : "Vyberte BPS."}
          </p>
        )}
        {data && (
          <Pagination page={data.page} pageSize={pageSize} total={data.total} busy={busy} onPage={setPage} />
        )}
      </PagePanel>
      {message && <p className="notice success" role="status">{message}</p>}
      {editor && data && (
        <TaskForm
          plantId={plantId}
          today={data.today}
          timeZone={data.timeZone}
          devices={devices}
          groups={groups}
          task={editor.task}
          close={() => setEditor(undefined)}
          saved={() => {
            setEditor(undefined);
            reload();
          }}
        />
      )}
      {history && (
        <TaskHistory taskId={history} close={() => setHistory(undefined)} />
      )}
      {tomorrow && <Modal title="Provést zítra" close={()=>{if(!scheduling)setTomorrow(undefined);}} closeDisabled={scheduling}>
        <p>{tomorrow.currentVersion?.name ?? tomorrow.latestVersion.name}</p>
        <p>Naplánovat kontrolu na zítřek? Dnešní dosud nevyplněná kontrola se na zítřek přesune. Pravidelný kalendář zůstane zachován.</p>
        <ErrorMessage message={scheduleError}/>
        <div className="form-actions"><button disabled={scheduling} onClick={()=>void schedule()}>{scheduling ? "Ukládám…" : "Naplánovat na zítra"}</button></div>
      </Modal>}
    </div>
  );
}
