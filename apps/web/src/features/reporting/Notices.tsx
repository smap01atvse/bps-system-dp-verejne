import { useEffect, useState } from 'react';
import { listNotices, createNotice, updateNotice } from '../../shared/api/api-client';
import { Modal, Field, ErrorMessage } from '../../shared/components/ui';
type Notice = Awaited<ReturnType<typeof listNotices>>['items'][number];
const priority = { URGENT: 'Důležité', WARNING: 'Upozornění', INFO: 'Informace' };
export function localInput(iso: string, zone: string) { const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)); const get = (t: string) => parts.find(p => p.type === t)!.value; return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`; }
export function instant(value: string, zone: string) { const base = Date.parse(value + 'Z'); let time = base; for (let n = 0; n < 4; n++)
    time = base - (Date.parse(localInput(new Date(time).toISOString(), zone) + 'Z') - time); if (!Number.isFinite(time) || localInput(new Date(time).toISOString(), zone) !== value)
    throw new Error('Tento místní čas neexistuje. Zvolte jiný čas.'); return new Date(time).toISOString(); }
export function Notices({ plantId, timeZone = 'Europe/Prague', manage = false }: {
    plantId: string;
    timeZone?: string;
    manage?: boolean;
}) {
    const [page,setPage]=useState(1);
    const [data, setData] = useState<Awaited<ReturnType<typeof listNotices>>>(), [error, setError] = useState(''), [refresh, setRefresh] = useState(0), [edit, setEdit] = useState<Notice | null | undefined>(), [busy, setBusy] = useState(false);
    useEffect(() => { let live = true; setData(undefined); setError(''); if (!plantId)
        return; void listNotices({ plantId, ...(manage ? { archive: 'true' as const,page } : {}) }).then(d => { if (live)
        setData(d); }).catch(() => live && setError('Provozní sdělení se nepodařilo načíst.')); return () => { live = false; }; }, [plantId, manage, refresh,page]);
    const items = [...(data?.items ?? [])].sort((a, b) => ['URGENT', 'WARNING', 'INFO'].indexOf(a.priority) - ['URGENT', 'WARNING', 'INFO'].indexOf(b.priority) || b.createdAt.localeCompare(a.createdAt));
    async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); const f = new FormData(event.currentTarget); setBusy(true); setError(''); try {
        const body = { plantId, deviceId: edit?.deviceId ?? null, title: String(f.get('title')), text: String(f.get('text')), priority: String(f.get('priority')) as Notice['priority'], state: String(f.get('state')) as Notice['state'], validFrom: instant(String(f.get('from')), timeZone), validUntil: f.get('until') ? instant(String(f.get('until')), timeZone) : null };
        if (edit)
            await updateNotice(edit.id, { ...body, expectedVersion: edit.version });
        else
            await createNotice(body);
        setEdit(undefined);
        setPage(1);
        setRefresh(v => v + 1);
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'Uložení se nezdařilo.');
    }
    finally {
        setBusy(false);
    } }
    if (!manage && !error && data && !items.length)
        return null;
    return <section className={`notice-board ${manage ? 'panel catalog-panel' : ''}`} aria-label="Provozní sdělení"><div className="toolbar"><h2>Provozní sdělení</h2>{manage && data?.canManage && <button style={{ marginLeft: 'auto' }} onClick={() => setEdit(null)}>Nové sdělení</button>}<button className="secondary" onClick={() => setRefresh(v => v + 1)} aria-label="Obnovit sdělení">Obnovit</button></div><ErrorMessage message={error}/>{!data && !error && plantId && <p role="status">Načítám sdělení…</p>}{data && !items.length && manage && <p>Dosud nejsou vytvořena žádná sdělení.</p>}
 {items.map(n => <article key={n.id} className={`notice notice-${n.priority.toLowerCase()}`}><details open={manage}><summary><strong>{n.title}</strong><span>{priority[n.priority]}{manage ? ' · ' + ({ DRAFT: 'Koncept', PUBLISHED: 'Zveřejněno', ARCHIVED: 'Archivováno' }[n.state]) : ''}</span></summary><p className="notice-text">{n.text}</p><small>{n.authorName} · {new Date(n.updatedAt).toLocaleString('cs-CZ', { timeZone })}<br />Platnost od {new Date(n.validFrom).toLocaleString('cs-CZ', { timeZone })}{n.validUntil ? ' do ' + new Date(n.validUntil).toLocaleString('cs-CZ', { timeZone }) : ''}</small></details>{manage && data?.canManage && n.state !== 'ARCHIVED' && <button className="secondary" onClick={() => setEdit(n)}>Upravit sdělení</button>}</article>)}
 {manage && data && (
  <nav className="pagination" aria-label="Stránkování sdělení">
    <span>
      <button
        type="button"
        className="text-button"
        aria-label="Předchozí stránka"
        title="Předchozí stránka"
        disabled={page <= 1}
        onClick={() => setPage(p => p - 1)}
      >
        <img src="/icons/sipka_leva.svg" alt="" />
      </button>
    </span>

    <span className="page-number" aria-live="polite">
      {page}
    </span>

    <span>
      <button
        type="button"
        className="text-button"
        aria-label="Následující stránka"
        title="Následující stránka"
        disabled={!data.hasMore}
        onClick={() => setPage(p => p + 1)}
      >
        <img src="/icons/sipka_prava.svg" alt="" />
      </button>
    </span>
  </nav>
)}
 {edit !== undefined && <Modal title={edit ? 'Upravit sdělení' : 'Nové provozní sdělení'} close={() => setEdit(undefined)} closeDisabled={busy}><form onSubmit={e => void save(e)}><fieldset disabled={busy}><Field label="Nadpis"><input name="title" defaultValue={edit?.title ?? ''} maxLength={160} required/></Field><Field label="Sdělení"><textarea name="text" defaultValue={edit?.text ?? ''} maxLength={4000} required/></Field><Field label="Priorita"><select name="priority" defaultValue={edit?.priority ?? 'INFO'}>{Object.entries(priority).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field><Field label="Stav"><select name="state" defaultValue={edit?.state ?? 'DRAFT'}><option value="DRAFT">Koncept</option><option value="PUBLISHED">Zveřejněno</option><option value="ARCHIVED">Archivováno</option></select></Field><Field label={`Platnost od (${timeZone})`}><input type="datetime-local" name="from" required defaultValue={localInput(edit?.validFrom ?? new Date().toISOString(), timeZone)}/></Field><Field label={`Platnost do (${timeZone}, volitelné)`}><input type="datetime-local" name="until" defaultValue={edit?.validUntil ? localInput(edit.validUntil, timeZone) : ''}/></Field><ErrorMessage message={error}/><div className="form-actions"><button disabled={busy}>Uložit sdělení</button></div></fieldset></form></Modal>}
 </section>;
}
