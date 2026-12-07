import {
  DeviceScanDialog,
  type ScanTarget,
} from "../fieldwork/DeviceScanDialog";
import { QrIcon } from "../fieldwork/QrIcon";
import { useEffect, useRef, useState } from "react";
import { getDailyPlan, startGroupExecution } from "../../shared/api/api-client";
import { PagePanel } from "../../shared/components/PagePanel";
import { SubmitInspection } from "./SubmitInspection";
import { ExecutionDetail } from "./ExecutionDetail";
import { PlanGroups } from "./PlanGroups";
import { LateSubmissionsDialog } from "./LateSubmissions";
type Plan = Awaited<ReturnType<typeof getDailyPlan>>;
export function DailyPlanPage({
  plantId,
  actorId,
  ownOnly = false,
}: {
  plantId: string;
  actorId: string;
  ownOnly?: boolean;
}) {
  const [data, setData] = useState<Plan>();
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedIds, setSubmittedIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [submissionMessage, setSubmissionMessage] = useState("");
  const [execution, setExecution] = useState<string>();
  const [lateSubmissions, setLateSubmissions] = useState(false);
  const [focusTask, setFocusTask] = useState<string>();
  const [scan, setScan] = useState<{ target?: ScanTarget }>();
  const [selectedDevice, setSelectedDevice] = useState<ScanTarget>();
  const pendingFocus = useRef<ScanTarget | undefined>(undefined);
  useEffect(() => {
    setScan(undefined);
    setSelectedDevice(undefined);
    pendingFocus.current = undefined;
  }, [plantId]);
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    if (!plantId) {
      setData(undefined);
      setBusy(false);
      return;
    }
    void getDailyPlan(plantId, {})
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((e) => {
        if (alive) {
          setData(undefined);
          setError(e instanceof Error ? e.message : "Chyba připojení.");
        }
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [plantId, refresh]);
  useEffect(() => {
    const refresh = () => setRefresh((v) => v + 1);
    window.addEventListener("bps-synced", refresh);
    const timer = window.setInterval(() => setRefresh((v) => v + 1), 60000);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("bps-synced", refresh);
    };
  }, []);
  const reload = () => setRefresh((v) => v + 1);
  useEffect(() => {
    const target = pendingFocus.current;
    const group = data?.groups.find((g) => g.id === target?.groupId);
    if (
      !target ||
      !group ||
      (group.qrRequired &&
        !(group.verifiedDeviceIds ?? []).includes(target.deviceId))
    )
      return;
    const summary = document.getElementById(
      `plan-device-${target.groupId}-${target.deviceId}`,
    );
    if (summary) {
      summary.focus({ preventScroll: true });
      summary.scrollIntoView?.({ block: "nearest" });
      pendingFocus.current = undefined;
    }
  }, [data]);
  async function start(groupId: string, taskId?: string) {
    setStarting(true);
    setError("");
    try {
      const result = await startGroupExecution(groupId, {});
      setFocusTask(taskId);
      setExecution(result.id);
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Zahájení se nezdařilo.");
    } finally {
      setStarting(false);
    }
  }
  const groups =
    data?.groups.filter(
      (g) => (!ownOnly || g.summary.total > 0) && g.state !== "SUBMITTED" && !submittedIds.includes(g.executionId ?? "") &&
        (!ownOnly || g.performerId === actorId || g.canStart),
    ) ?? [];
  const totals = data
    ? groups.reduce(
        (total, g) => ({
          required: total.required + g.summary.required,
          remaining: total.remaining + g.summary.remainingRequired,
          documented:
            total.documented + g.summary.required - g.summary.remainingRequired,
        }),
        { required: 0, remaining: 0, documented: 0 },
      )
    : undefined;
  const noWork = !!data && !!plantId && data.plantId === plantId && !error && groups.length === 0;
  const hasSubmittedWork = data?.groups.some((g) =>
    g.performerId === actorId &&
    (g.state === "SUBMITTED" || submittedIds.includes(g.executionId ?? "")),
  ) ?? false;
  const hasQr = noWork || groups.some((g) => g.qrRequired === true);
  const canScan = groups.some(
    (g) => g.performerId === actorId && (g.canStart || g.state === "DRAFT"),
  );
  return (
    <>
      {data && (
        <p className="business-date">
          <img src="/icons/kalendar_blue.svg" alt="" />
          <time dateTime={data.date}>
            {new Date(`${data.date}T00:00:00Z`).toLocaleDateString("cs-CZ", {
              timeZone: "UTC",
            })}
          </time>
        </p>
      )}
      <div className={hasQr ? "technical-plan-layout" : undefined}>
        {noWork ? (
          <section className="plan-finished" role="status" aria-label="Dnešní kontroly">
            <strong>100 %</strong>
            <p>{hasSubmittedWork
              ? "Dnes jsi udělal všechny kontroly, co byly potřeba."
              : "Dnes nemáš přiřazené žádné kontroly."}<br />
              {hasSubmittedWork
                ? "Všechno je hotové a v pořádku. Díky za práci."
                : "Pro dnešek tu není nic k vyplnění."}
            </p>
          </section>
        ) : <PagePanel
          title="Denní plán kontrol"
          busy={busy}
          retainContentWhileBusy={!!data}
          error={error}
          reload={reload}
        >
          {data && (
            <>
              {totals && (
                <div className="plan-summary">
                  <div>
                    <strong>
                      <img src="/icons/povinny_orange.svg" alt="" />
                      {totals.required}
                    </strong>
                    <span>Povinné kontroly</span>
                  </div>
                  <div>
                    <strong>
                      <img src="/icons/vyplneno_green.svg" alt="" />
                      {totals.documented}
                    </strong>
                    <span>Vyplněné</span>
                  </div>
                  <div>
                    <strong>
                      <img src="/icons/nevyplneno_red.svg" alt="" />
                      {totals.remaining}
                    </strong>
                    <span>Nevyplněné</span>
                  </div>
                </div>
              )}
              {totals && (
                <div className="completion-progress">
                  <progress
                    aria-label="Vyplnění povinných kontrol"
                    max={totals.required || 1}
                    value={totals.documented}
                  />
                  <small>
                    Vyplněno {totals.documented}/{totals.required}
                  </small>
                </div>
              )}
              {totals && totals.required > 0 && totals.remaining === 0 && (
                <section className="plan-complete" role="status">
                  <strong>100 %</strong>
                  <h2>Všechny povinné kontroly jsou vyplněné.</h2>
                  <p>
                    {groups.some((g) => (!ownOnly || g.summary.total > 0) && g.state !== "SUBMITTED")
                      ? "Vyberte níže okruhy a odešlete inspekci."
                      : "Výsledky byly odeslány. Děkujeme za práci."}
                  </p>
                </section>
              )}
              <PlanGroups
                groups={groups}
                starting={starting || busy || submitting}
                actorId={actorId}
                selectedDevice={selectedDevice}
                scanDevice={(group, deviceId) =>
                  !busy &&
                  !starting &&
                  setScan({ target: { groupId: group.id, deviceId } })
                }
                open={(g) => {
                  setFocusTask(undefined);
                  if (g.executionId) setExecution(g.executionId);
                  else void start(g.id);
                }}
                openTask={(g, taskId) => {
                  if (g.executionId) {
                    setFocusTask(taskId);
                    setExecution(g.executionId);
                  } else if (g.canStart) void start(g.id, taskId);
                }}
              />
              <SubmitInspection
                plan={{...data, groups}}
                onBusyChange={setSubmitting}
                actorId={actorId}
                submitted={(_id, ids) => {
                  setSubmittedIds(previous => [...new Set([...previous, ...ids])]);
                  setSubmissionMessage(
                    "Inspekce byla odeslána. Najdete ji v Historii kontrol.",
                  );
                  setSelectedDevice(undefined);
                  reload();
                }}
              />
              <button className="secondary" disabled={busy || submitting} onClick={() => setLateSubmissions(true)}>Odeslat dříve dokončené okruhy</button>
            </>
          )}
          {!plantId && <p className="empty">Vyberte BPS.</p>}
        </PagePanel>}
        {hasQr && (
          <aside className="plan-qr-rail">
            <button
              className="plan-scan-button"
              disabled={!canScan || starting || busy || submitting}
              onClick={() => setScan({})}
            >
              <QrIcon />
              <span>Skenovat QR kód</span>
            </button>
          </aside>
        )}
      </div>
      {noWork && (
        <button className="text-button plan-previous-submissions" disabled={busy || submitting}
          onClick={() => setLateSubmissions(true)}>Odeslat dříve dokončené okruhy</button>
      )}
      {scan && data && (
        <DeviceScanDialog
          key={`${plantId}:${scan.target?.deviceId ?? "global"}`}
          plantId={plantId}
          actorId={actorId}
          groups={groups}
          target={scan.target}
          close={() => setScan(undefined)}
          verified={(target) => {
            pendingFocus.current = target;
            setSelectedDevice(target);
            setScan(undefined);
            reload();
          }}
        />
      )}
      {submissionMessage && (
        <p role="status" className="notice success">
          {submissionMessage}
        </p>
      )}
      {execution && (
        <ExecutionDetail
          id={execution}
          initialTaskId={focusTask}
          changed={reload}
          close={() => {
            setExecution(undefined);
            reload();
          }}
        />
      )}
      {lateSubmissions && data && <LateSubmissionsDialog plantId={plantId} actorId={actorId} today={data.today} close={() => setLateSubmissions(false)} submitted={reload} />}
    </>
  );
}
