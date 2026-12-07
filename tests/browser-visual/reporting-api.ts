// Isolated UI fixture: no Entra, SQL or real SharePoint writes.
export async function reportingApi(path: string, init: RequestInit): Promise<{
    handled: boolean;
    data?: unknown;
}> {
    const result = (data: unknown) => ({ handled: true, data }), role = new URLSearchParams(location.search).get('role') ?? 'OPERATOR', manage = role !== 'OPERATOR';
    if (path.startsWith('/notices')) {
        const items = JSON.parse(sessionStorage.getItem('i4-notices') ?? '[]');
        if (init.method === 'POST') {
            const b = JSON.parse(String(init.body)), item = { ...b, id: crypto.randomUUID(), version: 1, createdBy: 'u1', updatedBy: 'u1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), authorName: 'Testovací technik' };
            items.push(item);
            sessionStorage.setItem('i4-notices', JSON.stringify(items));
            return result({ id: item.id });
        }
        return result({ canManage: manage, items: path.includes('archive=true') ? items : items.filter((i: {
                state: string;
            }) => i.state === 'PUBLISHED') });
    }
    if (path.startsWith('/reporting?')) {
        const q = new URLSearchParams(path.split('?')[1]);
        return result({ plantName: 'EFG Vyškov BPS', timeZone: 'Europe/Prague', from: q.get('from'), to: q.get('to'), reports: 2, pendingReviews: 1, documented: 5, outcomes: { OK: 2, MINOR: 1, MAJOR: 1, INFO: 1 }, openServiceNow: 2, repairedInPeriod: 1, daily: [{ date: q.get('to'), total: 5, faults: 2 }] });
    }
    if (path.startsWith('/exports')) {
        const items = JSON.parse(sessionStorage.getItem('i4-exports') ?? '[]');
        if (init.method === 'POST' && path === '/exports') {
            const b = JSON.parse(String(init.body)), row = { id: b.id, filename: 'BPS-ukazka.xlsx', sha256: 'a'.repeat(64), createdAt: new Date().toISOString(), mode: b.mode };
            if (!items.some((x: {
                id: string;
            }) => x.id === b.id)) {
                items.unshift(row);
                sessionStorage.setItem('i4-exports', JSON.stringify(items));
            }
            return result(row);
        }
        if (path.endsWith('/download'))
            return result({ filename: 'BPS-ukazka.xlsx', sha256: 'a'.repeat(64), base64: btoa('synthetic browser download; workbook verified separately') });
        if (path.endsWith('/sharepoint')) {
            const row = { id: 'sp1', exportId: path.split('/')[2], state: 'PENDING', attempts: 0, lastError: null, webUrl: null, createdAt: new Date().toISOString() };
            sessionStorage.setItem('i4-deliveries', JSON.stringify([row]));
            return result({ id: 'sp1' });
        }
        return result(items);
    }
    if (path.startsWith('/sharepoint-deliveries?'))
        return result({ configured: true, items: JSON.parse(sessionStorage.getItem('i4-deliveries') ?? '[]') });
    return { handled: false };
}
