import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { api } from '../../shared/api/auth';
import { Notices, instant, localInput } from './Notices';
import { ReportingPage } from './ReportingPage';
vi.mock('../../shared/api/auth', () => ({ api: vi.fn() }));
HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('notice local times follow the BPS zone and reject the spring DST gap', () => {
    expect(localInput('2026-11-29T10:00:00Z', 'Europe/Prague')).toBe('2026-11-29T11:00');
    expect(instant('2026-07-14T10:00', 'Europe/Prague')).toBe('2026-07-14T08:00:00.000Z');
    expect(() => instant('2026-03-29T02:30', 'Europe/Prague')).toThrow();
});
it('notice editor publishes a versioned BPS message and technical board has no edit controls', async () => {
    vi.mocked(api).mockImplementation(async (_path, init) => init?.method === 'POST' ? { id: 'n' } : { canManage: true, items: [] });
    const view = render(<Notices plantId="p" manage/>);
    fireEvent.click(await screen.findByRole('button', { name: 'Nové sdělení' }));
    fireEvent.change(screen.getByLabelText('Nadpis'), { target: { value: 'Řemen motoru' } });
    fireEvent.change(screen.getByLabelText('Sdělení'), { target: { value: 'Pozor na zvuk.' } });
    fireEvent.change(screen.getByLabelText('Stav'), { target: { value: 'PUBLISHED' } });
    fireEvent.click(screen.getByRole('button', { name: 'Uložit sdělení' }));
    await waitFor(() => expect(vi.mocked(api).mock.calls.some(c => c[1]?.method === 'POST')).toBe(true));
    const body = JSON.parse(String(vi.mocked(api).mock.calls.find(c => c[1]?.method === 'POST')![1]!.body));
    expect(body.plantId).toBe('p');
    expect(body.state).toBe('PUBLISHED');
    expect(body.deviceId).toBeNull();
    view.unmount();
    render(<Notices plantId="p"/>);
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Provozní sdělení' })).toBeNull());
    expect(screen.queryByRole('button', { name: 'Nové sdělení' })).toBeNull();
});
const summary = { plantName: 'Rapotín', timeZone: 'Europe/Prague', from: '2026-11-01', to: '2026-11-29', reports: 1, pendingReviews: 0, documented: 3, outcomes: { OK: 1, MINOR: 1, MAJOR: 0, INFO: 1 }, openServiceNow: 1, repairedInPeriod: 0, daily: [{ date: '2026-11-29', total: 3, faults: 1 }] };
it('supervisor summary does not request exports or show export buttons', async () => {
    vi.mocked(api).mockImplementation(async(path)=>path.startsWith('/reporting?')?summary:[]);
    render(<ReportingPage plantId="p" canExport={false}/>);
    await screen.findByText('Dokumentované výsledky');
    expect(screen.queryByRole('button', { name: /Innogy/ })).toBeNull();
    expect(vi.mocked(api).mock.calls.every(c => !c[0].startsWith('/exports')&&!c[0].startsWith('/sharepoint-deliveries'))).toBe(true);
    expect(screen.getByRole('progressbar')).toHaveProperty('value', 3);
});
it('manager export retries exactly the same ID and payload after an uncertain response', async () => {
    vi.mocked(api).mockImplementation(async (path, init) => { if (init?.method === 'POST')
        throw Error('Spojení přerušeno'); if (path.startsWith('/reporting?'))
        return summary; if (path.startsWith('/devices?')||path.startsWith('/task-groups?'))return [];
        if (path.startsWith('/exports?'))
        return []; return { configured: true, items: [] }; });
    render(<ReportingPage plantId="p" canExport/>);
    const make = await screen.findByRole('button', { name: 'Servisní list pro Innogy (.xlsx)' });
    await waitFor(() => expect(make).toHaveProperty('disabled', false));
    fireEvent.click(make);
    await screen.findByText('Spojení přerušeno');
    const first = vi.mocked(api).mock.calls.find(c => c[1]?.method === 'POST')![1]!.body;
    fireEvent.click(screen.getByRole('button', { name: 'Zopakovat vytvoření exportu' }));
    await waitFor(() => expect(vi.mocked(api).mock.calls.filter(c => c[1]?.method === 'POST')).toHaveLength(2));
    expect(vi.mocked(api).mock.calls.filter(c => c[1]?.method === 'POST')[1]![1]!.body).toBe(first);
});

it('report filters travel to the same reporting query',async()=>{vi.mocked(api).mockImplementation(async(path)=>path.startsWith('/reporting?')?summary:[]);render(<ReportingPage plantId="p" canExport={false}/>);await screen.findByText('Dokumentované výsledky');fireEvent.change(screen.getByLabelText('Původní stav'),{target:{value:'MAJOR'}});await waitFor(()=>expect(vi.mocked(api).mock.calls.some(c=>c[0].includes('outcome=MAJOR'))).toBe(true));});
