import { useEffect, useState } from "react";
import { getDailyPlan, startGroupExecution } from "../../shared/api/api-client";
import { PagePanel } from "../../shared/components/PagePanel";
import { SubmitInspection } from "./SubmitInspection";
import { ExecutionDetail } from "./ExecutionDetail";
import { PlanGroups } from "./PlanGroups";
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
  const [error, setError] = useState("");
  const [submissionMessage, setSubmissionMessage] = useState("");
  const [execution, setExecution] = useState<string>();
  const [focusTask, setFocusTask] = useState<string>();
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
    const timer = window.setInterval(() => setRefresh((v) => v + 1), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const reload = () => setRefresh((v) => v + 1);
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
      (g) => !ownOnly || g.performerId === actorId || g.canStart,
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
  return (
    <>
      {data && <p className="business-date"><img src="/icons/kalendar_blue.svg" alt="" /><time dateTime={data.date}>{new Date(`${data.date}T00:00:00Z`).toLocaleDateString("cs-CZ",{timeZone:"UTC"})}</time></p>}
      <PagePanel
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
                  Dokumentováno {totals.documented}/{totals.required} · INFO
                  není fyzicky provedená kontrola
                </small>
              </div>
            )}
            {totals && totals.required > 0 && totals.remaining === 0 && (
              <section className="plan-complete" role="status">
                <strong>100 %</strong>
                <h2>Všechny povinné kontroly jsou vyplněné.</h2>
                <p>Výsledky závad a INFO zůstávají uvedené u jednotlivých kontrol.</p>
                <p>{groups.some((g) => g.state !== "SUBMITTED")
                  ? "Dokončete rozpracované okruhy a odešlete inspekci."
                  : "Výsledky byly odeslány. Děkujeme za práci."}</p>
              </section>
            )}
            <PlanGroups
              groups={groups}
              starting={starting}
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
              plan={data}
              actorId={actorId}
              submitted={(id) => {
                setSubmissionMessage(
                  `Inspekce ${id} byla odeslána. Najdete ji v Historii kontrol.`,
                );
                reload();
              }}
            />
            {!groups.length && (
              <p className="empty">
                Pro tento den nemáte dostupné kontrolní okruhy.
              </p>
            )}
          </>
        )}
        {!plantId && <p className="empty">Vyberte BPS.</p>}
      </PagePanel>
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
    </>
  );
}
