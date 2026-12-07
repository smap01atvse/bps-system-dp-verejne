import { useEffect, useRef, useState } from 'react';
import { listDevices, listTaskGroups, createExport, downloadExport, getReporting, listExports, sendExportToSharePoint, listSharePointDeliveries } from '../../shared/api/api-client';
import { ErrorMessage } from '../../shared/components/ui';
type Query = Parameters<typeof getReporting>[0];
const states: Record<string, string> = { PENDING: 'Čeká na přenos', PROCESSING: 'Probíhá přenos', FAILED: 'Přenos se nezdařil', DELIVERED: 'Uloženo na SharePointu', SUPPRESSED: 'Přenos zastaven – změna přístupu nebo cíle' };
export function ReportingPage({ plantId, timeZone = 'Europe/Prague', canExport }: {
    plantId: string;
    timeZone?: string;
    canExport: boolean;
}) {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const [from, setFrom] = useState(today.slice(0, 8) + '01'), [to, setTo] = useState(today), [data, setData] = useState<Awaited<ReturnType<typeof getReporting>>>(), [exports, setExports] = useState<Awaited<ReturnType<typeof listExports>>>([]), [deliveries, setDeliveries] = useState<Awaited<ReturnType<typeof listSharePointDeliveries>>>(), [error, setError] = useState(''), [status, setStatus] = useState(''), [busy, setBusy] = useState(false), [refresh, setRefresh] = useState(0);
    const [deviceId,setDeviceId]=useState(''),[taskGroupId,setTaskGroupId]=useState(''),[outcome,setOutcome]=useState<Query['outcome']>(),[devices,setDevices]=useState<Awaited<ReturnType<typeof listDevices>>>([]),[groups,setGroups]=useState<Awaited<ReturnType<typeof listTaskGroups>>>([]);
    const query:Query={plantId,from,to,...(deviceId?{deviceId}:{}),...(taskGroupId?{taskGroupId}:{}),...(outcome?{outcome}:{})};
    useEffect(()=>{let live=true;void Promise.all([listDevices({plantId}),listTaskGroups({plantId})]).then(([d,g])=>{if(live){setDevices(d);setGroups(g);}}).catch(()=>live&&setError('Filtry zařízení a okruhů se nepodařilo načíst.'));return()=>{live=false;};},[plantId]);
    const pending = useRef<Parameters<typeof createExport>[0] | undefined>(undefined);
    useEffect(() => { let live = true; setError(''); setData(undefined); setExports([]); setDeliveries(undefined); if (!plantId)
        return; void Promise.all([getReporting(query), ...(canExport ? [listExports({ plantId }), listSharePointDeliveries({ plantId })] : [])]).then(([r, e, d]) => { if (live) {
        setData(r as Awaited<ReturnType<typeof getReporting>>);
        if (e)
            setExports(e as Awaited<ReturnType<typeof listExports>>);
        if (d)
            setDeliveries(d as Awaited<ReturnType<typeof listSharePointDeliveries>>);
    } }).catch(e => live && setError(e instanceof Error ? e.message : 'Přehled se nepodařilo načíst.')); return () => { live = false; }; }, [plantId, from, to, deviceId, taskGroupId, outcome, canExport, refresh]);
    async function download(id: string) { const d = await downloadExport(id), bytes = Uint8Array.from(atob(d.base64), c => c.charCodeAt(0)), url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); const a = document.createElement('a'); a.href = url; a.download = d.filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
    async function make(mode: 'MATRIX' | 'DETAIL') { setBusy(true); setError(''); try {
        pending.current ??= { id: crypto.randomUUID(), mode, query };
        const r = await createExport(pending.current);
        pending.current = undefined;
        setRefresh(v => v + 1);
        await download(r.id);
        setStatus('Export byl vytvořen. Můžete jej stáhnout nebo odeslat na SharePoint.');
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'Export se nezdařil.');
    }
    finally {
        setBusy(false);
    } }
    async function action(fn: () => Promise<unknown>) { setBusy(true); setError(''); try {
        await fn();
        setRefresh(v => v + 1);
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'Operace se nezdařila.');
    }
    finally {
        setBusy(false);
    } }
    const max = Math.max(...(data?.daily.map(d => d.total) ?? [1]), 1);
    return <section className="panel catalog-panel reporting"><div className="toolbar"><h2>Přehledy a exporty</h2><button className="secondary" onClick={() => setRefresh(v => v + 1)} disabled={busy}>Obnovit přehled</button></div><fieldset className="toolbar" disabled={busy || !!pending.current}><label className="field">Provozní den od<input type="date" value={from} max={to} onChange={e => setFrom(e.target.value)}/></label><label className="field">Provozní den do<input type="date" value={to} min={from} onChange={e => setTo(e.target.value)}/></label><label className="field">Zařízení<select value={deviceId} onChange={e=>setDeviceId(e.target.value)}><option value="">Všechna zařízení</option>{devices.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label className="field">Okruh<select value={taskGroupId} onChange={e=>setTaskGroupId(e.target.value)}><option value="">Všechny okruhy</option>{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label><label className="field">Původní stav<select value={outcome??''} onChange={e=>setOutcome(e.target.value?e.target.value as Query['outcome']:undefined)}><option value="">Všechny stavy</option><option value="OK">Bez závady</option><option value="MINOR">Mírná závada</option><option value="MAJOR">Závažná závada</option><option value="INFO">Informace</option></select></label></fieldset><ErrorMessage message={error}/>{status && <p role="status">{status}</p>}
 {data && <><p>{data.plantName} · {data.from} až {data.to} · {data.timeZone}</p><div className="reporting-counters">{[['Odeslané reporty', data.reports], ['Čeká na hodnocení', data.pendingReviews], ['Dokumentované výsledky', data.documented], ['Otevřené závady nyní', data.openServiceNow], ['Opravené případy v období', data.repairedInPeriod]].map(([label, value]) => <article key={label}><strong>{value}</strong><span>{label}</span></article>)}</div><h3>Původní výsledky kontrol</h3><div className="reporting-outcomes">{Object.entries(data.outcomes).map(([k, v]) => <p className={`reporting-outcome outcome-${k}`} key={k}><strong>{v}</strong> {{ OK: 'Bez závady', MINOR: 'Mírná závada', MAJOR: 'Závažná závada', INFO: 'Informace' }[k]}</p>)}</div><h3>Výsledky podle provozního dne</h3><div className="table-scroll"><table><thead><tr><th>Den</th><th>Výsledky</th><th>Z toho závady</th><th>Průběh</th></tr></thead><tbody>{data.daily.map(d => <tr key={d.date}><td>{d.date}</td><td>{d.total}</td><td>{d.faults}</td><td><progress aria-label={`Výsledky ${d.date}`} max={max} value={d.total}/></td></tr>)}</tbody></table></div>{!data.daily.length && <p>Ve vybraném období nejsou odeslané výsledky.</p>}</>}
 {canExport && <><div className="form-actions"><button disabled={busy || !data} onClick={() => void make('MATRIX')}>{pending.current ? 'Zopakovat vytvoření exportu' : 'Servisní list pro Innogy (.xlsx)'}</button><button className="secondary" disabled={busy || !data || !!pending.current} onClick={() => void make('DETAIL')}>Podrobný export (.xlsx)</button></div><h3>Vytvořené exporty</h3><p className="instructions">SharePoint přenos zpracovává serverová fronta. Stav obnovíte tlačítkem Obnovit přehled.</p>{exports.map(e => { const d = deliveries?.items.find(d => d.exportId === e.id); return <article className="export-entry" key={e.id}><strong>{e.filename}</strong><small>{new Date(e.createdAt).toLocaleString('cs-CZ', { timeZone })}</small><div><button className="secondary" disabled={busy} onClick={() => void action(() => download(e.id))}>Stáhnout Excel</button><button disabled={busy || !deliveries?.configured || !!d} onClick={() => void action(async () => { await sendExportToSharePoint(e.id, {}); setStatus('Export byl zařazen do fronty pro SharePoint.'); })}>Odeslat na SharePoint</button></div>{d && <p role="status">{states[d.state] ?? d.state}{d.lastError ? ' · ' + d.lastError : ''}{d.webUrl && <a href={d.webUrl} target="_blank" rel="noopener noreferrer"> Otevřít soubor</a>}</p>}</article>; })}{deliveries && !deliveries.configured && <p>Pro tuto BPS zatím není nastaven cílový SharePoint.</p>}</>}
 </section>;
}
