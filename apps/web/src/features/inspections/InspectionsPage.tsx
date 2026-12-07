import {ReportReviewModal} from "../service/ReportReviewPanel";
import { outcomeLabels } from "../../shared/components/OutcomeBadge";
import { Pagination } from "../../shared/components/Pagination";
import { useEffect, useState } from "react";
import { listInspections } from "../../shared/api/api-client";
import { PagePanel } from "../../shared/components/PagePanel";
import { InspectionDetail } from "./InspectionDetail";
export function InspectionsPage({ plantId,canReview=false }: { plantId: string;canReview?:boolean }) {
  const [data, setData] =
      useState<Awaited<ReturnType<typeof listInspections>>>(),
    [page, setPage] = useState(1),
    [fromDate, setFromDate] = useState(""),
    [toDate, setToDate] = useState(""),
    [refresh, setRefresh] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [detail, setDetail] = useState<string>(),
    [reviewId,setReviewId]=useState<string>();
  useEffect(() => {
    let alive = true;
    setError("");
    setBusy(true);
    setData(undefined);
    if (!plantId) {
      setBusy(false);
      return;
    }
    void listInspections({
      plantId,
      page,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    })
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((e) => {
        if (alive)
          setError(e instanceof Error ? e.message : "Načtení se nezdařilo.");
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
  return () => {
      alive = false;
    };
  }, [plantId, page, fromDate, toDate, refresh]);
  function changed(){setRefresh(v=>v+1);}
  return (
    <>
      <PagePanel
        title="Seznam reportů"
        catalog
        summary={data && <span className="catalog-range">{data.total ? (page-1)*25+1 : 0}–{Math.min(page*25,data.total)}/{data.total}</span>}
        busy={busy}
        error={error}
        reload={() => setRefresh((v) => v + 1)}
        actions={
          <details className="report-filters">
          <summary title="Filtrovat reporty" aria-label="Filtrovat reporty"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18l-7 8v7l-4 2v-9z"/></svg></summary>
          <div className="toolbar history-filters">
            <label className="field">
              <span>Provozní den od</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <label className="field">
              <span>Provozní den do</span>
              <input
                type="date"
                min={fromDate || undefined}
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <button
              className="secondary"
              onClick={() => {
                setFromDate("");
                setToDate("");
                setPage(1);
              }}
            >
              Resetovat filtr
            </button>
          </div>
          </details>
        }
      >
        {data && (
          <>
            <div className="table-scroll">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>ID reportu</th><th>Datum</th><th>Uživatel</th><th>E-mail</th><th>Celkem</th><th>Stav</th>
                    <th>Zhodnocení</th><th>Akce</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r.id}>
                      <td><span className="report-id" title={r.id}>#{r.id}</span></td>
                      <td title={`Odesláno ${new Date(r.submittedAt).toLocaleString("cs-CZ", {timeZone:r.timeZone})}`}>{new Date(`${r.businessDate}T00:00:00Z`).toLocaleDateString("cs-CZ", {timeZone:"UTC"})}{r.late && <span className="late-label" title="Odesláno po skončení provozního dne"> · pozdě</span>}</td>
                      <td>{r.performerName}</td><td>{r.performerEmail ?? "—"}</td>
                      <td>{r.summary.documented}</td>
                      <td><span className="outcome-counts">{([['OK',r.summary.ok],['MINOR',r.summary.minor],['MAJOR',r.summary.major],['INFO',r.summary.info]] as const).map(([outcome,count]) => <span className={`outcome-count outcome-${outcome}`} key={outcome} aria-label={`${outcomeLabels[outcome]}: ${count}`}><span className="status-square" aria-hidden="true" />{count}</span>)}</span></td>
                      <td>{r.reviewState==="ARCHIVED"?"Archivovaný":r.reviewState==="REVIEWED"?"Zhodnocený":"Čeká na zhodnocení"}</td>
                      <td>
                        <button
                          className="text-button"
                          aria-label="Detail inspekce" title="Detail inspekce"
                          onClick={() => setDetail(r.id)}
                        >
                          <img className="ui-icon" src="/icons/informace_blue.svg" alt="" />
                        </button>
                        {canReview&&<button className="text-button" aria-label="Zhodnotit report" title="Zhodnotit report" disabled={r.reviewState==="ARCHIVED"} onClick={()=>setReviewId(r.id)}><img className="ui-icon" src="/icons/vyplneno_green.svg" alt=""/></button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!data.items.length && (
              <p className="empty">
                Pro zvolený filtr nejsou dostupné žádné inspekce.
              </p>
            )}
            <Pagination page={page} total={data.total} busy={busy} onPage={setPage} />
          </>
        )}
        {!plantId && <p className="empty">Vyberte BPS.</p>}
      </PagePanel>
      {reviewId&&<ReportReviewModal id={reviewId} close={()=>setReviewId(undefined)} saved={changed}/>}
      {detail && (
        <InspectionDetail id={detail} close={() => {setDetail(undefined);changed();}} />
      )}
    </>
  );
}
